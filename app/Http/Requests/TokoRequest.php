<?php

namespace App\Http\Requests;

use App\Support\Gudang;
use App\Support\NomorWa;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Simpan toko mitra (PRD F0): nama, pemilik, tipe, area, alamat, nomor WhatsApp (disimpan 62...), koordinat atau tautan Google Maps (opsional), titipan awal. */
class TokoRequest extends FormRequest
{
    /** Tautan ini menjadi href di layar kurir, jadi hanya alamat Google Maps lewat https yang diterima. */
    private const TAUTAN_MAPS = '#^https://(maps\.app\.goo\.gl/|goo\.gl/maps/|maps\.google\.(com|co\.id)[/?]|(www\.)?google\.(com|co\.id)/maps[/?])\S+$#iD';

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nama' => trim((string) $this->input('nama')),
            'namaPemilik' => trim((string) $this->input('namaPemilik')) ?: null,
            'tipe' => $this->input('tipe') ?: 'warung',
            'area' => trim((string) $this->input('area')),
            'alamat' => trim((string) $this->input('alamat')) ?: null,
            'wa' => NomorWa::rapikan((string) $this->input('wa')),
            'lat' => $this->filled('lat') ? $this->input('lat') : null,
            'lng' => $this->filled('lng') ? $this->input('lng') : null,
            'tautanMaps' => $this->filled('tautanMaps') ? $this->input('tautanMaps') : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'nama' => ['required', 'string', 'max:60'],
            'namaPemilik' => ['nullable', 'string', 'max:40'],
            'tipe' => ['required', Rule::in(array_keys(Gudang::TIPE_TOKO))],
            'area' => ['required', 'string', 'max:40'],
            'alamat' => ['required', 'string', 'max:160'],
            'wa' => ['required', 'regex:/^62[1-9][0-9]{7,12}$/'],
            'lat' => ['nullable', 'numeric', 'between:-11,6', 'required_with:lng'],
            'lng' => ['nullable', 'numeric', 'between:95,141', 'required_with:lat'],
            'tautanMaps' => ['nullable', 'string', 'max:1000', 'regex:'.self::TAUTAN_MAPS],
            'saldoAwal' => ['sometimes', 'nullable', 'array'],
            'saldoAwal.*' => ['nullable', 'integer', 'min:0', 'max:9999'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $v) {
            // Orientasi menyimpan ulang toko pertama: namanya sendiri bukan nama kembar.
            $id = $this->routeIs('orientasi.toko') ? app(Gudang::class)->tokoPertama() : $this->route('id');
            $nama = mb_strtolower($this->input('nama'));
            $produk = array_column(app(Gudang::class)->produk(), 'id');
            foreach (array_keys((array) $this->input('saldoAwal', [])) as $pid) {
                if (! in_array((int) $pid, $produk, true)) {
                    $v->errors()->add('saldoAwal', 'Ada produk titipan awal yang tidak dikenal. Muat ulang halaman lalu coba lagi.');
                    break;
                }
            }
            foreach (app(Gudang::class)->toko(false) as $t) {
                if ((int) $t['id'] !== (int) $id && mb_strtolower($t['nama']) === $nama) {
                    $v->errors()->add('nama', 'Sudah ada toko dengan nama ini. Tambahkan nama jalan atau area supaya mudah dibedakan.');
                }
            }
        }];
    }

    public function messages(): array
    {
        return [
            'nama.required' => 'Isi nama toko.',
            'nama.max' => 'Nama toko paling panjang 60 huruf.',
            'namaPemilik.max' => 'Nama pemilik paling panjang 40 huruf.',
            'tipe.*' => 'Pilih tipe toko.',
            'saldoAwal.*.*' => 'Jumlah titipan awal ditulis angka bulat, 0 sampai 9999.',
            'area.required' => 'Isi area atau kecamatan toko.',
            'area.max' => 'Area paling panjang 40 huruf.',
            'alamat.required' => 'Isi alamat toko supaya kurir tahu tujuannya.',
            'alamat.max' => 'Alamat paling panjang 160 huruf.',
            'wa.required' => 'Isi nomor WhatsApp toko. Tagihan dikirim ke nomor ini.',
            'wa.regex' => 'Nomor WhatsApp belum benar. Tulis seperti 0812 3456 7890.',
            'lat.*' => 'Titik lokasi tidak terbaca. Tempel tautan Google Maps atau tulis seperti -6.89, 107.61.',
            'lng.*' => 'Titik lokasi tidak terbaca. Tempel tautan Google Maps atau tulis seperti -6.89, 107.61.',
            'tautanMaps.*' => 'Tautan Google Maps tidak dikenali. Salin lagi dari tombol Bagikan di Google Maps, atau kosongkan.',
        ];
    }
}
