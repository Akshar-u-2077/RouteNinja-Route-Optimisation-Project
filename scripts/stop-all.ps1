<#
.SYNOPSIS
  Stops all local RouteNinja development services (ports 3000, 5173, 8001, 8002, 8003).
#>
$ports = @(8001, 8002, 8003, 3000, 5173)
foreach ($port in $ports) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if ($conns) {
    foreach ($c in $conns) {
      $proc = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue
      if ($proc) {
        Write-Host "Stopping $($proc.ProcessName) (PID $($proc.Id)) on port $port"
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
      }
    }
  } else {
    Write-Host "No listener on port $port"
  }
}
Write-Host "Done."
