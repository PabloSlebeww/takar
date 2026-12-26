<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StockReport extends Model
{
    protected $table = 'stock_reports';

    protected $guarded = [];

    public function items()
    {
        return $this->hasMany(StockReportItem::class)->orderBy('product_id');
    }
}
