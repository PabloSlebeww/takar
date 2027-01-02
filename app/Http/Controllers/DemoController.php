<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Gudang;
use App\Support\HapusData;
use App\Support\IsiDemo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * "Coba demo": setiap pengunjung mendapat akun demo sendiri berisi data contoh (IsiDemo), tanpa kata sandi
 * yang perlu diingat. Akun demo dihapus otomatis setelah 7 hari (takar:bersihkan-demo).
 */
class DemoController extends Controller
{
    public function mulai(Request $request): RedirectResponse
    {
        $user = DB::transaction(function () {
            $user = User::create([
                'name' => config('takar.demo.nama'),
                'email' => 'demo-'.Str::lower(Str::random(10)).'@demo.takar',
                'password' => Hash::make(Str::random(40)),
                'is_demo' => true,
            ]);
            IsiDemo::isi($user, now());

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        return to_route('dashboard');
    }

    public function ulang(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->is_demo, 403);

        // Data diisi ulang dulu, baru berkas foto lama dihapus: penyimpanan yang menggantung tidak meninggalkan demo kosong.
        $foto = HapusData::data($user);
        $user->update(['name' => config('takar.demo.nama')]);
        IsiDemo::isi($user, now());
        HapusData::hapusSemua($foto);
        app()->forgetInstance(Gudang::class);

        return to_route('dashboard')->with('toast', 'Data demo kembali seperti awal.');
    }
}
