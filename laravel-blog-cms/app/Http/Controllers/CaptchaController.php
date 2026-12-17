<?php

namespace App\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;

class CaptchaController extends Controller
{
    /**
     * Generate a crisp GD PNG CAPTCHA compatible with mews/captcha validation.
     */
    public function generate(?string $config = 'flat'): Response
    {
        $length = 6;
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $code = '';
        for ($i = 0; $i < $length; $i++) {
            $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }

        $lower = strtolower($code);
        $hash = Hash::make($lower);

        session([
            'captcha' => [
                'sensitive' => false,
                'key' => $hash,
                'encrypt' => false,
            ],
        ]);
        Cache::put('captcha_' . md5($hash), str_split($lower), 60);

        $width = 230;
        $height = 56;
        $im = imagecreatetruecolor($width, $height);

        // Soft light slate/indigo gradient background
        for ($y = 0; $y < $height; $y++) {
            $r = (int) (238 + ($y / $height) * 10);
            $g = (int) (242 + ($y / $height) * 8);
            $b = 255;
            $rowColor = imagecolorallocate($im, $r, $g, $b);
            imageline($im, 0, $y, $width, $y, $rowColor);
        }

        // Subtle noise dots
        for ($i = 0; $i < 160; $i++) {
            $dotColor = imagecolorallocate($im, random_int(140, 210), random_int(150, 215), random_int(180, 235));
            imagesetpixel($im, random_int(0, $width - 1), random_int(0, $height - 1), $dotColor);
        }

        // Interference lines
        for ($i = 0; $i < 5; $i++) {
            $lineColor = imagecolorallocate($im, random_int(99, 175), random_int(102, 180), random_int(200, 245));
            imageline(
                $im,
                random_int(0, (int) ($width / 3)),
                random_int(4, $height - 4),
                random_int((int) ($width * 2 / 3), $width),
                random_int(4, $height - 4),
                $lineColor
            );
        }

        // Render each character scaled up cleanly using GD built-in font 5
        $palette = [
            [64, 89, 232],
            [30, 41, 59],
            [124, 58, 237],
            [13, 148, 136],
            [190, 24, 93],
        ];

        $slotWidth = ($width - 28) / $length;
        for ($i = 0; $i < $length; $i++) {
            $rgb = $palette[array_rand($palette)];
            $glyphCanvas = imagecreatetruecolor(14, 20);
            imagealphablending($glyphCanvas, false);
            imagesavealpha($glyphCanvas, true);
            $transparent = imagecolorallocatealpha($glyphCanvas, 0, 0, 0, 127);
            imagefill($glyphCanvas, 0, 0, $transparent);

            $glyphColor = imagecolorallocate($glyphCanvas, $rgb[0], $rgb[1], $rgb[2]);
            imagechar($glyphCanvas, 5, 2, 2, $code[$i], $glyphColor);

            $angle = random_int(-16, 16);
            $rotated = imagerotate($glyphCanvas, $angle, $transparent);
            $rw = imagesx($rotated);
            $rh = imagesy($rotated);

            $destX = (int) (14 + $i * $slotWidth + random_int(0, 4));
            $destY = (int) (10 + random_int(-3, 5));
            $destW = (int) round($rw * 2.0);
            $destH = (int) round($rh * 1.9);

            imagealphablending($im, true);
            imagecopyresampled($im, $rotated, $destX, $destY, 0, 0, $destW, $destH, $rw, $rh);
            imagedestroy($glyphCanvas);
            imagedestroy($rotated);
        }

        ob_start();
        imagepng($im);
        $png = ob_get_clean();
        imagedestroy($im);

        return response($png, 200, [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
        ]);
    }
}
