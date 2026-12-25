<?php

namespace App\Http\Requests;

use App\Support\GudangSesi;
use App\Support\NomorWa;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/** Simpan toko mitra (PRD F0): nama, area, alamat, nomor WhatsApp (disimpan 62...), koordinat opsional. */
class TokoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nama' => trim((string) $this->input('nama')),
            'area' => trim((string) $this->input('area')),
            'alamat' => trim((string) $this->input('alamat')) ?: null,
            'wa' => NomorWa::rapikan((string) $this->input('wa')),
            'lat' => $this->filled('lat') ? $this->input('lat') : null,
            'lng' => $this->filled('lng') ? $this->input('lng') : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'nama' => ['required', 'string', 'max:60'],
            'area' => ['required', 'string', 'max:40'],
            'alamat' => ['nullable', 'string', 'max:160'],
            'wa' => ['required', 'regex:/^62[1-9][0-9]{7,12}$/'],
            'lat' => ['nullable', 'numeric', 'between:-11,6', 'required_with:lng'],
            'lng' => ['nullable', 'numeric', 'between:95,141', 'required_with:lat'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $v) {
            $id = $this->route('id');
            $nama = mb_strtolower($this->input('nama'));
            foreach (app(GudangSesi::class)->toko(false) as $t) {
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
            'area.required' => 'Isi area atau kecamatan toko.',
            'area.max' => 'Area paling panjang 40 huruf.',
            'alamat.max' => 'Alamat paling panjang 160 huruf.',
            'wa.required' => 'Isi nomor WhatsApp toko. Tagihan dikirim ke nomor ini.',
            'wa.regex' => 'Nomor WhatsApp belum benar. Tulis seperti 0812 3456 7890.',
            'lat.*' => 'Titik lokasi tidak terbaca. Tempel tautan Google Maps atau tulis seperti -6.89, 107.61.',
            'lng.*' => 'Titik lokasi tidak terbaca. Tempel tautan Google Maps atau tulis seperti -6.89, 107.61.',
        ];
    }
}
