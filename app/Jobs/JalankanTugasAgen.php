<?php

namespace App\Jobs;

use App\Agent\AgentRunner;
use App\Support\Gudang;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Throwable;

/** Satu tugas agen, satu percobaan: mengulang bisa memanggil LLM dua kali untuk perintah yang sama. */
class JalankanTugasAgen implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public bool $failOnTimeout = true;

    public function __construct(public readonly int $userId, public readonly int $taskId) {}

    public function handle(AgentRunner $runner): void
    {
        $runner->jalankan($this->userId, $this->taskId);
    }

    /** Galat tak terduga, timeout, atau worker mati (job diambil lagi setelah retry_after): tugas ditandai gagal. */
    public function failed(?Throwable $e): void
    {
        $nomor = DB::table('agent_tasks')->where('id', $this->taskId)->where('user_id', $this->userId)->value('nomor');
        if ($nomor !== null) {
            Gudang::untuk($this->userId)->akhiriTugas((int) $nomor, 'gagal', '', Gudang::GALAT_SERVER);
        }
    }
}
