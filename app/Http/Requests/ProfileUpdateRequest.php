<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],
            // Sesi yang tertinggal login tidak boleh mengganti email lalu mengambil akun lewat lupa kata sandi.
            // Akun demo dilewati: emailnya memang tidak pernah diganti (ProfileController).
            'current_password' => $this->user()->is_demo ? [] : ['required', 'current_password'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'email.required' => 'Tulis alamat email.',
            'email.email' => 'Tulis alamat email yang benar, misalnya nama@gmail.com.',
            'email.max' => 'Alamat email terlalu panjang.',
            'email.unique' => 'Email ini sudah dipakai akun lain.',
            'current_password.required' => 'Tulis kata sandi untuk memastikan.',
            'current_password.current_password' => 'Kata sandi tidak cocok.',
        ];
    }

    /** Email disimpan huruf kecil (sama seperti saat daftar). */
    protected function prepareForValidation(): void
    {
        $this->merge(['email' => strtolower(trim((string) $this->input('email')))]);
    }
}
