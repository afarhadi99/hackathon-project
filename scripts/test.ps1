# PowerShell helper: runs backend tests inside running container
param(
  [ValidateSet("exec","run","local")]
  [string]$mode = "exec"
)

switch ($mode) {
  "exec" { docker-compose exec backend pytest -q }
  "run"  { docker-compose run --rm backend pytest -q }
  "local" { cd backend; pytest -q; cd .. }
}