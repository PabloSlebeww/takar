<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/** Akun sungguhan wajib memastikan email; akun demo (email buatan) dianggap sudah. */
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public function hasVerifiedEmail(): bool
    {
        return (bool) $this->is_demo || $this->email_verified_at !== null;
    }

    public function sendEmailVerificationNotification(): void
    {
        if (! $this->is_demo) {
            $this->notify(new \App\Notifications\EmailVerifikasi);
        }
    }

    /** Alamat demo tidak bisa menerima email; tidak ada reset kata sandi untuk akun demo. */
    public function sendPasswordResetNotification($token): void
    {
        if (! $this->is_demo) {
            $this->notify(new \App\Notifications\EmailResetSandi($token));
        }
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'is_demo',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_demo' => 'boolean',
        ];
    }

    public function pengaturanUsaha()
    {
        return $this->hasOne(PengaturanUsaha::class);
    }
}
