<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    protected $table = 'invoices';

    protected $guarded = [];

    public function items()
    {
        return $this->hasMany(InvoiceItem::class)->orderBy('urutan');
    }
}
