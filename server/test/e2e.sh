#!/bin/bash
# End-to-end API check. Needs the API running on freshly seeded data: npm run seed && npm test
B=${API:-http://localhost:5050/api}
j() { curl -s -H 'Content-Type: application/json' "$@"; }
code() { curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' "$@"; }
pass=0; fail=0
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; pass=$((pass+1)); else echo "FAIL $1 (got $2, want $3)"; fail=$((fail+1)); fi; }

check "no token -> 401" "$(code $B/interns)" 401
check "wrong password -> 401" "$(code -X POST $B/auth/login -d '{"email":"admin@qubenix.ai","password":"x"}')" 401
check "inactive intern login -> 403" "$(code -X POST $B/auth/login -d '{"email":"rohan@qubenix.ai","password":"intern123"}')" 403

A=$(j -X POST $B/auth/login -d '{"email":"admin@qubenix.ai","password":"admin123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
I=$(j -X POST $B/auth/login -d '{"email":"aarav@qubenix.ai","password":"intern123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
HA="Authorization: Bearer $A"; HI="Authorization: Bearer $I"

check "me returns no password" "$(j -H "$HA" $B/auth/me | grep -c password)" 0
check "intern blocked from admin route -> 403" "$(code -H "$HI" $B/interns)" 403
check "stats" "$(j -H "$HA" $B/dashboard/stats)" '{"totalInterns":3,"activeInterns":2,"totalTasks":5,"completedTasks":1,"pendingTasks":2,"inProgressTasks":2,"awaitingReview":1}'

NEW=$(j -X POST -H "$HA" $B/interns -d '{"name":"Test User","email":"test@x.com","password":"secret1","department":"QA","role":"admin"}')
NID=$(echo "$NEW" | node -pe 'JSON.parse(require("fs").readFileSync(0))._id')
check "create intern ignores role=admin" "$(echo "$NEW" | node -pe 'JSON.parse(require("fs").readFileSync(0)).role')" intern
check "duplicate email -> 400" "$(code -X POST -H "$HA" $B/interns -d '{"name":"T","email":"test@x.com","password":"secret1"}')" 400
check "short password -> 400" "$(code -X POST -H "$HA" $B/interns -d '{"name":"T","email":"t2@x.com","password":"1"}')" 400
check "update intern" "$(j -X PUT -H "$HA" $B/interns/$NID -d '{"phone":"123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).phone')" 123
TU=$(j -X POST $B/auth/login -d '{"email":"test@x.com","password":"secret1"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
check "bad id -> 400" "$(code -H "$HA" $B/interns/notanid)" 400

T=$(j -X POST -H "$HA" $B/tasks -d "{\"title\":\"E2E task\",\"assignedTo\":\"$NID\",\"deadline\":\"2026-12-31\",\"priority\":\"High\"}")
TID=$(echo "$T" | node -pe 'JSON.parse(require("fs").readFileSync(0))._id')
check "create task populated" "$(echo "$T" | node -pe 'JSON.parse(require("fs").readFileSync(0)).assignedTo.name')" "Test User"
check "task to non-intern -> 400" "$(code -X POST -H "$HA" $B/tasks -d '{"title":"x","assignedTo":"000000000000000000000000","deadline":"2026-12-31"}')" 400
check "filter by priority" "$(j -H "$HA" "$B/tasks?priority=High" | node -pe 'JSON.parse(require("fs").readFileSync(0)).every(t=>t.priority==="High")')" true

check "aarav cannot start other's task -> 404" "$(code -X PATCH -H "$HI" $B/tasks/$TID/start)" 404
AT=$(j -H "$HI" $B/tasks/mine | node -pe 'JSON.parse(require("fs").readFileSync(0)).find(t=>t.status==="Pending")._id')
check "aarav starts own task" "$(j -X PATCH -H "$HI" $B/tasks/$AT/start | node -pe 'JSON.parse(require("fs").readFileSync(0)).status')" "In Progress"
check "empty submit -> 400" "$(code -X POST -H "$HI" $B/tasks/$AT/submit -d '{}')" 400
check "javascript: url -> 400" "$(code -X POST -H "$HI" $B/tasks/$AT/submit -d '{"githubUrl":"javascript:alert(1)"}')" 400
check "submit" "$(j -X POST -H "$HI" $B/tasks/$AT/submit -d '{"description":"done","githubUrl":"https://github.com/a/b"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).reviewStatus')" submitted
check "reject" "$(j -X PATCH -H "$HA" $B/tasks/$AT/review -d '{"decision":"rejected","feedback":"add tests"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.status+"/"+r.reviewStatus')" "In Progress/rejected"
check "review again without resubmit -> 400" "$(code -X PATCH -H "$HA" $B/tasks/$AT/review -d '{"decision":"approved"}')" 400
j -X POST -H "$HI" $B/tasks/$AT/submit -d '{"description":"added tests"}' >/dev/null
check "approve" "$(j -X PATCH -H "$HA" $B/tasks/$AT/review -d '{"decision":"approved"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.status+"/"+r.reviewStatus')" "Completed/approved"
check "submit on completed -> 400" "$(code -X POST -H "$HI" $B/tasks/$AT/submit -d '{"description":"x"}')" 400

check "deactivated user's old token -> 401" "$(j -X PUT -H "$HA" $B/interns/$NID -d '{"status":"inactive"}' >/dev/null; code -H "Authorization: Bearer $TU" $B/auth/me)" 401
check "delete intern" "$(code -X DELETE -H "$HA" $B/interns/$NID)" 200
check "their task deleted too" "$(code -X DELETE -H "$HA" $B/tasks/$TID)" 404
echo "== $pass passed, $fail failed"
exit $fail
