<?php

namespace App\Http\Requests;

use App\Support\Gudang;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Simpan produk (PRD F0): nama, harga modal (opsional, untuk untung kotor), harga setor, harga jual saran (opsional), masa simpan. */
class ProdukRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nama' => trim((string) $this->input('nama')),
            'namaPendek' => trim((string) $this->input('namaPendek')),
            'hargaModal' => $this->filled('hargaModal') ? $this->input('hargaModal') : null,
            'hargaJualSaran' => $this->filled('hargaJualSaran') ? $this->input('hargaJualSaran') : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'nama' => ['required', 'string', 'max:60'],
            'namaPendek' => ['required', 'string', 'max:14'],
            'ikon' => ['required', Rule::in(Gudang::IKON_PRODUK)],
            'hargaModal' => ['nullable', 'integer', 'min:0', 'max:10000000'],
            'hargaSetor' => ['required', 'integer', 'min:100', 'max:10000000'],
            'hargaJualSaran' => ['nullable', 'integer', 'max:10000000', 'gte:hargaSetor'],
            'masaSimpanHari' => ['required', 'integer', 'min:1', 'max:730'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $v) {
            // Orientasi menyimpan ulang produk pertama: namanya sendiri bukan nama kembar.
            $id = $this->routeIs('orientasi.produk') ? app(Gudang::class)->produkPertama() : $this->route('id');
            $nama = mb_strtolower($this->input('nama'));
            foreach (app(Gudang::class)->produk(false) as $p) {
                if ((int) $p['id'] !== (int) $id && mb_strtolower($p['nama']) === $nama) {
                    $v->errors()->add('nama', 'Sudah ada produk dengan nama ini.');
                }
            }
        }];
    }

    public function messages(): array
    {
        return [
            'nama.required' => 'Isi nama produk.',
            'nama.max' => 'Nama produk paling panjang 60 huruf.',
            'namaPendek.required' => 'Isi nama pendek untuk grafik dan surat jalan.',
            'namaPendek.max' => 'Nama pendek paling panjang 14 huruf.',
            'ikon.*' => 'Pilih salah satu ikon.',
            'hargaSetor.required' => 'Isi harga setor. Angka ini dipakai untuk menghitung tagihan.',
            'hargaSetor.integer' => 'Harga setor ditulis tanpa koma atau titik.',
            'hargaSetor.min' => 'Harga setor paling kecil Rp 100.',
            'hargaSetor.max' => 'Harga setor terlalu besar. Periksa lagi angkanya.',
            'hargaModal.integer' => 'Harga modal ditulis tanpa koma atau titik.',
            'hargaModal.min' => 'Harga modal tidak boleh minus.',
            'hargaModal.max' => 'Harga modal terlalu besar. Periksa lagi angkanya.',
            'hargaJualSaran.integer' => 'Harga jual ditulis tanpa koma atau titik.',
            'hargaJualSaran.max' => 'Harga jual terlalu besar. Periksa lagi angkanya.',
            'hargaJualSaran.gte' => 'Harga jual saran lebih kecil dari harga setor, toko akan rugi. Naikkan harga jualnya atau kosongkan.',
            'masaSimpanHari.required' => 'Isi berapa hari produk ini tahan.',
            'masaSimpanHari.integer' => 'Masa simpan ditulis dalam hari, tanpa koma.',
            'masaSimpanHari.min' => 'Masa simpan paling sedikit 1 hari.',
            'masaSimpanHari.max' => 'Masa simpan paling lama 730 hari (2 tahun).',
        ];
    }
}
