<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Store extends Model
{
    protected $table = 'stores';

    protected $guarded = [];

    public function openingStocks()
    {
        return $this->hasMany(OpeningStock::class);
    }
}
