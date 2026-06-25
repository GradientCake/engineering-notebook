#!/usr/bin/env bash
# Run once to lock down the repo.
# Usage: ./scripts/setup-repo.sh datarobot/engineering-notebook-dr
set -euo pipefail

REPO="${1:-}"
if [[ -z "$REPO" ]]; then
  echo "Usage: $0 datarobot/<repo-name>"
  exit 1
fi

echo "Configuring $REPO..."

# Internal visibility (visible to all org members, not public)
gh repo edit "$REPO" --visibility internal --accept-visibility-change-consequences

# Add FDE team with write access
gh api -X PUT "/orgs/datarobot/teams/fde-team/repos/$REPO" -f permission=push

# Squash merges only; auto-delete head branches after merge
gh repo edit "$REPO" \
  --enable-squash-merge \
  --enable-merge-commit=false \
  --enable-rebase-merge=false \
  --delete-branch-on-merge

# Branch protection on main:
#   - Require PR with 1 approving code-owner review, dismiss stale reviews
#   - Require status checks (Bun CI jobs): test, typecheck — branch up to date
gh api -X PUT "repos/$REPO/branches/main/protection" --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["test", "typecheck"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": true,
    "required_approving_review_count": 1
  },
  "restrictions": null
}
EOF

echo "Done. $REPO is configured."
echo "Verify: gh api repos/$REPO/branches/main/protection | jq '.required_status_checks.contexts'"
