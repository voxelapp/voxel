# Drives the built Windows binary and screenshots every section.
$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force -Path shots | Out-Null
$bin = "src-tauri/target/release/voxel.exe"
if (!(Test-Path $bin)) { Write-Host "binary missing: $bin"; exit 1 }

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

function Shot($name) {
  $b = [System.Windows.Forms.SystemInformation]::VirtualScreen
  $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($b.Left, $b.Top, 0, 0, $bmp.Size)
  $bmp.Save("shots/$name.png", [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Host "shot $name"
}
function Key($k) { [System.Windows.Forms.SendKeys]::SendWait($k); Start-Sleep 2 }

Start-Process $bin
Start-Sleep 14

Shot "01-home"
foreach ($i in 2..9) { Key "^$i"; Shot ("0{0}-key{0}" -f $i) }
Key "^k"; Shot "10-palette"; Key "{ESC}"
Key "^n"; Shot "11-capture"; Key "{ESC}"
Key "^b"; Shot "12-sidebar-hidden"; Key "^b"

Get-Process voxel -ErrorAction SilentlyContinue | Stop-Process -Force
Get-ChildItem shots/ | Select-Object Name, Length
