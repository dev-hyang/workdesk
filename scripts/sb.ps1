# Supabase CLI for the dedicated "side-projects" project, with an automatic per-process login.
#
#   .\scripts\sb.ps1 query -f supabase\migrations\003_signin_log.sql   # run a SQL file (Management API: no DB password, no direct port)
#   .\scripts\sb.ps1 query "select count(*) from public.ws_party"      # run a statement
#   .\scripts\sb.ps1 whoami                                            # which projects this token can see (read-only)
#
# How the login works: the access token of the account that owns side-projects lives in `.supabase-token` (git-ignored, one line).
# This script hands it to the CLI for THIS process only (SUPABASE_ACCESS_TOKEN), so the family-apps login stored by
# `supabase login` (baby-log / home-pantry) is never replaced. Create the token once: Supabase dashboard (signed in as the
# side-projects account) > Account > Access Tokens > Generate; paste it as the only line of `.supabase-token`.
param([Parameter(Position = 0, Mandatory)][ValidateSet("query", "whoami", "link")][string]$Cmd, [Parameter(ValueFromRemainingArguments)][string[]]$Rest)
$ErrorActionPreference = "Stop"
$Ref = "rajawsmcfdqasdovxpga"   # side-projects (public project ref, same as in public/js/cloud/config.js)
$root = Split-Path $PSScriptRoot -Parent

# workdesk\.supabase-token first, then the sideworks folder above the repo (outside git, so it can never be committed).
$tokenFile = @((Join-Path $root ".supabase-token"), (Join-Path (Split-Path $root -Parent) ".supabase-token")) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $tokenFile) { Write-Error "Missing .supabase-token in $root or its parent - see the header of this script (create an access token and save it there)."; exit 2 }
$token = (Get-Content $tokenFile -TotalCount 1).Trim()
if ($token -notmatch '^sbp_[0-9a-f]{20,}$') { Write-Error "$tokenFile does not look like a Supabase access token (expected sbp_...)."; exit 2 }

# fnm does not put node on PATH in non-interactive shells: use the newest installed version, and the CLI from %USERPROFILE%\.supabase-cli.
$node = Get-ChildItem "$env:APPDATA\fnm\node-versions\*\installation\node.exe" | Sort-Object { [version]($_.FullName -replace '.*node-versions\\v([\d.]+)\\.*', '$1') } | Select-Object -Last 1
$env:PATH = "$($node.DirectoryName);$env:USERPROFILE\.supabase-cli\node_modules\.bin;$env:PATH"

$env:SUPABASE_ACCESS_TOKEN = $token   # process-scoped; gone when this script ends
try {
  $ErrorActionPreference = "Continue"   # show the CLI's own stderr instead of dying silently on it
  # Run through cmd /c: called straight from PowerShell 5.1 the npm shim drops the CLI's stdout (query results), so a run looked like a silent exit 1.
  $q = [string][char]34
  $extra = ($Rest | ForEach-Object { $q + ($_ -replace $q, ($q + $q)) + $q }) -join " "
  $cli = switch ($Cmd) {
    "whoami" { "projects list -o json" }
    "link" { "link --project-ref $Ref $extra" }   # once per checkout: saves the IPv4 pooler address in supabase\.temp (fixes DbConfigIpv6Error)
    default { "db query --linked --project-ref $Ref $extra" }
  }
  cmd /c "supabase $cli 2>&1"
  exit $LASTEXITCODE
} finally { Remove-Item Env:\SUPABASE_ACCESS_TOKEN -ErrorAction SilentlyContinue }
