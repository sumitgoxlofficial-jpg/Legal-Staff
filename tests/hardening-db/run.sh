#!/usr/bin/env bash
# Applies the real migrations 0001..0044 that matter (core, admin, directory, partner network, hardening) to a throwaway PostgreSQL 16
# and checks the audit fixes. Set PGBIN if the binaries are elsewhere. Needs no network.
set -euo pipefail
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}; HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$HERE/../..; D=$(mktemp -d /var/tmp/ls-pgtest.XXXXXX); PORT=${PGPORT:-5546}
RUN=(); [ "$(id -u)" = 0 ] && { chown postgres "$D"; RUN=(su postgres -c); }
start="$PGBIN/initdb -U postgres -D $D/data -A trust >/dev/null && $PGBIN/pg_ctl -D $D/data -o '-p $PORT -k $D' -l $D/log -w start >/dev/null"
if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$start"; else bash -c "$start"; fi
cleanup() { stop="$PGBIN/pg_ctl -D $D/data -m immediate stop >/dev/null 2>&1"; if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$stop" || true; else bash -c "$stop" || true; fi; rm -rf "$D"; }
trap cleanup EXIT
P="psql -h $D -p $PORT -U postgres -qAt -v ON_ERROR_STOP=1"
$P -f "$HERE/stub.sql" >/dev/null
for m in 0001_core 0022_court_intelligence 0023_court_refresh 0005_reminders 0006_trial 0007_drive 0010_upi 0013_promo_codes 0014_remove_razorpay 0019_team_chat 0020_chat_files_reactions 0021_seat_pricing 0018_super_admin 0026_directory_membership 0027_directory_compare_reviews 0029_is_super_admin 0039_partner_network 0041_partner_monthly_earnings 0042_partner_instant_access 0043_support_ai 0044_security_hardening 0045_core_app_hardening 0046_remaining_fixes 0047_list_verified_only 0048_member_roles 0049_account_erase 0050_partner_doc_review 0051_site_banner 0052_directory_lite 0056_directory_search 0057_directory_search_eligibility 0058_directory_categories; do
  f="$ROOT/supabase/migrations/$m.sql"; sed -e 's/^create extension if not exists pg_cron;//' -e 's/^create extension if not exists pg_net[^;]*;//' "$f" > "$D/m.sql"
  $P -f "$D/m.sql" >/dev/null 2>"$D/err" || { echo "MIGRATION $m FAILED"; cat "$D/err"; exit 1; }
done
echo "migrations apply"
for m in 0044_security_hardening 0045_core_app_hardening 0046_remaining_fixes 0047_list_verified_only 0048_member_roles 0049_account_erase 0050_partner_doc_review 0051_site_banner 0052_directory_lite 0056_directory_search 0057_directory_search_eligibility 0058_directory_categories; do $P -f "$ROOT/supabase/migrations/$m.sql" >/dev/null && echo "$m re-applies"; done
psql -h "$D" -p "$PORT" -U postgres -qAt -f "$HERE/hardening-db.test.sql" 2>&1 | grep -v '^$'

# Only the isolated test database is modified. The production check itself is read-only.
gate="$ROOT/scripts/seo/check-profile-rollout.sql"
if $P -f "$gate" >"$D/gate" 2>&1; then
  echo 'Empty permission ledger did not block rollout'; exit 1
fi
grep -q 'Blocked: no eligible public profiles' "$D/gate"
# Isolate a single existing fixture to test both a clean rollout and a mixed inventory.
$P -c "update public.directory_applications set status='info' where paid_at is not null and status='verified';
       update public.directory_applications set status='verified', paid_at=now() where id='APP-A1';
       insert into public.directory_search_permissions(application_id,consent_at,approved_at)
       values ('APP-A1',now(),now());"
$P -f "$gate" >/dev/null
$P -c "update public.directory_applications set status='verified' where paid_at is not null and status='info';"
if $P -f "$gate" >"$D/gate" 2>&1; then
  echo 'Unreviewed URL removal did not block rollout'; exit 1
fi
grep -q 'Blocked: review potential URL removals' "$D/gate"
echo 'Rollout gate checks passed'
$P -f "$ROOT/supabase/migrations/0059_digilocker_identity.sql"
$P -f "$ROOT/supabase/migrations/0059_digilocker_identity.sql"
$P -f "$HERE/digilocker.test.sql"
$P -f "$ROOT/scripts/seo/category-coverage.sql"
