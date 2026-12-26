<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;

/**
 * Cadangan database harian: mysqldump (--single-transaction, tanpa mengunci tabel) dikompres gzip ke disk
 * `cadangan` (R2 privat di production). Menyimpan 14 berkas terbaru. Kata sandi lewat MYSQL_PWD, tidak di argumen.
 * Cara memulihkan: docs/PEMULIHAN.md.
 */
class Cadangkan extends Command
{
    protected $signature = 'takar:cadangkan';

    protected $description = 'Cadangkan database ke disk cadangan dan simpan 14 berkas terbaru';

    private const SIMPAN = 14;

    public function handle(): int
    {
        $db = config('database.connections.mysql');
        $hasil = Process::timeout(600)
            ->env(['MYSQL_PWD' => (string) $db['password']])
            ->run([
                config('takar.mysqldump', 'mysqldump'),
                '--single-transaction', '--quick', '--no-tablespaces', '--routines',
                '--host='.$db['host'], '--port='.$db['port'], '--user='.$db['username'],
                $db['database'],
            ]);

        if ($hasil->failed() || trim($hasil->output()) === '') {
            $this->error('Cadangan gagal: '.trim($hasil->errorOutput() ?: 'mysqldump tidak menghasilkan apa pun'));

            return self::FAILURE;
        }

        $nama = 'takar-'.now()->format('Ymd-Hi').'.sql.gz';
        $disk = Storage::disk('cadangan');
        $disk->put($nama, gzencode($hasil->output(), 9));
        $this->info("Tersimpan {$nama} (".number_format(strlen($disk->get($nama)) / 1024, 1).' KB)');

        $lama = collect($disk->files())->filter(fn ($f) => preg_match('/^takar-\d{8}-\d{4}\.sql\.gz$/', $f))->sort()->values();
        foreach ($lama->slice(0, max(0, $lama->count() - self::SIMPAN)) as $f) {
            $disk->delete($f);
        }

        return self::SUCCESS;
    }
}
