param($x,$y)
Add-Type @"
using System; using System.Runtime.InteropServices;
public class M { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y); [DllImport("user32.dll")] public static extern bool GetCursorPos(out P p); public struct P { public int X,Y; } }
"@
[M]::SetCursorPos([int]$x,[int]$y) | Out-Null
$p = New-Object M+P; [M]::GetCursorPos([ref]$p) | Out-Null; "cursor $($p.X) $($p.Y)"
