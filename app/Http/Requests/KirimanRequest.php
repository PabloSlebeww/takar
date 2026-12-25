<?php

namespace App\Http\Requests;

use App\Support\GudangSesi;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Simpan kiriman (PRD F0): toko, tanggal, daftar produk dan jumlah, status draf atau dikirim.
 * Satu produk hanya sekali per kiriman. Kiriman berstatus dikirim tidak boleh bertanggal di masa depan.
 */
class KirimanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $gudang = app(GudangSesi::class);

        return [
            'tokoId' => ['required', 'integer', Rule::in(array_column($gudang->toko(false), 'id'))],
            'tanggal' => ['required', 'date_format:Y-m-d'],
            'status' => ['required', Rule::in(['draf', 'dikirim'])],
            'item' => ['required', 'array'],
            'item.*.produkId' => ['required', 'integer', 'distinct', Rule::in(array_column($gudang->produk(), 'id'))],
            'item.*.qty' => ['required', 'integer', 'min:0', 'max:9999'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $v) {
            $isi = array_filter((array) $this->input('item'), fn ($x) => (int) ($x['qty'] ?? 0) > 0);
            if ($isi === []) {
                $v->errors()->add('item', 'Isi jumlah minimal satu produk.');
            }
            $hariIni = app(GudangSesi::class)->hariIni();
            if ($this->input('status') === 'dikirim' && is_string($this->input('tanggal')) && $this->input('tanggal') > $hariIni) {
                $v->errors()->add('tanggal', 'Tanggal ini belum terjadi. Simpan sebagai draf dulu, lalu tandai dikirim saat barang berangkat.');
            }
        }];
    }

    public function messages(): array
    {
        return [
            'tokoId.required' => 'Pilih toko tujuan.',
            'tokoId.*' => 'Toko ini tidak ditemukan atau sudah berhenti dititipi.',
            'tanggal.required' => 'Isi tanggal kirim.',
            'tanggal.date_format' => 'Tanggal kirim tidak terbaca.',
            'status.*' => 'Pilih simpan sebagai draf atau dikirim.',
            'item.required' => 'Isi jumlah minimal satu produk.',
            'item.*.produkId.distinct' => 'Produk yang sama tercatat dua kali.',
            'item.*.produkId.*' => 'Produk ini tidak ditemukan.',
            'item.*.qty.*' => 'Jumlah ditulis dengan angka bulat 0 sampai 9.999.',
        ];
    }
}
