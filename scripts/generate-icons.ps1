Add-Type -AssemblyName System.Drawing
$srcPath = Join-Path $PSScriptRoot "..\build\appx\1024.png"
$source = [System.Drawing.Bitmap]::FromFile((Resolve-Path $srcPath))
$sizes = @(16, 24, 32, 48, 64, 128, 256, 512, 1024)
$outDir = Join-Path $PSScriptRoot "..\build\icons"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

foreach ($s in $sizes) {
    $dest = New-Object System.Drawing.Bitmap $s, $s
    $g = [System.Drawing.Graphics]::FromImage($dest)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.DrawImage($source, 0, 0, $s, $s)
    $g.Dispose()
    $outPath = Join-Path $outDir "${s}x${s}.png"
    $dest.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dest.Dispose()
    Write-Host "Created $outPath"
}
$source.Dispose()
