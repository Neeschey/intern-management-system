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
check "stats" "$(j -H "$HA" $B/dashboard/stats)" '{"totalInterns":3,"activeInterns":2,"totalTasks":8,"completedTasks":2,"pendingTasks":3,"inProgressTasks":3,"awaitingReview":1,"overdueTasks":1}'

NEW=$(j -X POST -H "$HA" $B/interns -d '{"name":"Test User","email":"test@x.com","password":"secret1","department":"QA","role":"admin"}')
NID=$(echo "$NEW" | node -pe 'JSON.parse(require("fs").readFileSync(0))._id')
check "create intern ignores role=admin" "$(echo "$NEW" | node -pe 'JSON.parse(require("fs").readFileSync(0)).role')" intern
check "duplicate email -> 400" "$(code -X POST -H "$HA" $B/interns -d '{"name":"T","email":"test@x.com","password":"secret1"}')" 400
check "short password -> 400" "$(code -X POST -H "$HA" $B/interns -d '{"name":"T","email":"t2@x.com","password":"1"}')" 400
check "short phone -> 400" "$(code -X PUT -H "$HA" $B/interns/$NID -d '{"phone":"123"}')" 400
check "update intern" "$(j -X PUT -H "$HA" $B/interns/$NID -d '{"phone":"9876500000"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).phone')" 9876500000
TU=$(j -X POST $B/auth/login -d '{"email":"test@x.com","password":"secret1"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
check "bad id -> 400" "$(code -H "$HA" $B/interns/notanid)" 400

T=$(j -X POST -H "$HA" $B/tasks -d "{\"title\":\"E2E task\",\"assignedTo\":\"$NID\",\"deadline\":\"2026-12-31\",\"priority\":\"High\"}")
TID=$(echo "$T" | node -pe 'JSON.parse(require("fs").readFileSync(0))._id')
check "create task populated" "$(echo "$T" | node -pe 'JSON.parse(require("fs").readFileSync(0)).assignedTo.name')" "Test User"
check "task to non-intern -> 400" "$(code -X POST -H "$HA" $B/tasks -d '{"title":"x","assignedTo":"000000000000000000000000","deadline":"2026-12-31"}')" 400
check "filter by priority uses the effective priority" "$(j -H "$HA" "$B/tasks?priority=High" | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.length>0&&r.every(t=>t.effectivePriority==="High")')" true

# Auto priority: dates are relative to today, and +3 days is avoided (it sits on the 72h line).
day() { node -pe "new Date(Date.now()+$1*864e5).toISOString().slice(0,10)"; }
mk() { j -X POST -H "$HA" $B/tasks -d "{\"title\":\"P\",\"assignedTo\":\"$NID\",\"deadline\":\"$1\",\"priority\":\"$2\"}"; }
field() { node -pe "JSON.parse(require('fs').readFileSync(0)).$1"; }
check "auto priority: due today, pending, set Low -> High" "$(mk $(day 0) Low | field effectivePriority)" High
check "auto priority: due in 2 days, pending, set Low -> High" "$(mk $(day 2) Low | field effectivePriority)" High
P2=$(mk $(day 2) Low | field _id)
check "auto priority: due in 2 days, in progress, set Low -> Medium" "$(j -X PUT -H "$HA" $B/tasks/$P2 -d '{"status":"In Progress"}' | field effectivePriority)" Medium
check "auto priority: due in 10 days keeps the admin's Low" "$(mk $(day 10) Low | field effectivePriority)" Low
check "auto priority never lowers the admin's High" "$(mk $(day 10) High | field effectivePriority)" High
P0=$(mk $(day 0) Low | field _id)
check "auto priority: a completed task keeps its priority" "$(j -X PUT -H "$HA" $B/tasks/$P0 -d '{"status":"Completed"}' | field effectivePriority)" Low
check "auto priority is not stored" "$(j -H "$HA" $B/tasks/$P2 -X PUT -d '{"title":"P"}' | field priority)" Low

check "interns list carries workload counts" "$(j -H "$HA" $B/interns | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.every(i=>Number.isInteger(i.openTasks)&&Number.isInteger(i.overdueTasks))')" true
check "aarav cannot start other's task -> 404" "$(code -X PATCH -H "$HI" $B/tasks/$TID/start)" 404
AT=$(j -H "$HI" $B/tasks/mine | node -pe 'JSON.parse(require("fs").readFileSync(0)).find(t=>t.status==="Pending")._id')
check "aarav starts own task" "$(j -X PATCH -H "$HI" $B/tasks/$AT/start | node -pe 'JSON.parse(require("fs").readFileSync(0)).status')" "In Progress"
T1=$(j -H "$HI" $B/tasks/mine | node -pe 'r=JSON.parse(require("fs").readFileSync(0)).find(t=>t._id=="'$AT'");r.startedAt?"set":"missing"')
check "start stamps startedAt" "$T1" set
check "empty submit -> 400" "$(code -X POST -H "$HI" $B/tasks/$AT/submit -d '{}')" 400
check "javascript: url -> 400" "$(code -X POST -H "$HI" $B/tasks/$AT/submit -d '{"githubUrl":"javascript:alert(1)"}')" 400
check "submit" "$(j -X POST -H "$HI" $B/tasks/$AT/submit -d '{"description":"done","githubUrl":"https://github.com/a/b"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).reviewStatus')" submitted
check "reject" "$(j -X PATCH -H "$HA" $B/tasks/$AT/review -d '{"decision":"rejected","feedback":"add tests"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.status+"/"+r.reviewStatus')" "In Progress/rejected"
check "review again without resubmit -> 400" "$(code -X PATCH -H "$HA" $B/tasks/$AT/review -d '{"decision":"approved"}')" 400
j -X POST -H "$HI" $B/tasks/$AT/submit -d '{"description":"added tests"}' >/dev/null
check "approve" "$(j -X PATCH -H "$HA" $B/tasks/$AT/review -d '{"decision":"approved"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.status+"/"+r.reviewStatus')" "Completed/approved"
T2=$(j -H "$HI" $B/tasks/mine | node -pe 'r=JSON.parse(require("fs").readFileSync(0)).find(t=>t._id=="'$AT'");(r.startedAt&&r.completedAt&&r.startedAt<=r.completedAt)?"ok":"bad"')
check "approve stamps completedAt after startedAt" "$T2" ok
check "admin-completed task gets completedAt" "$(j -H "$HA" $B/tasks | node -pe 'r=JSON.parse(require("fs").readFileSync(0)).find(t=>t._id=="'$P0'");r.completedAt?"set":"missing"')" set
check "submit on completed -> 400" "$(code -X POST -H "$HI" $B/tasks/$AT/submit -d '{"description":"x"}')" 400

S=$(j -X POST -H "$HA" $B/tasks -d "{\"title\":\"S\",\"assignedTo\":\"$NID\",\"deadline\":\"2026-12-31\",\"status\":\"Completed\"}")
SID=$(echo "$S" | node -pe 'JSON.parse(require("fs").readFileSync(0))._id')
check "new task ignores status in body" "$(echo "$S" | node -pe 'JSON.parse(require("fs").readFileSync(0)).status')" Pending
j -X POST -H "Authorization: Bearer $TU" $B/tasks/$SID/submit -d '{"description":"first try"}' >/dev/null
j -X PATCH -H "$HA" $B/tasks/$SID/review -d '{"decision":"rejected","feedback":"redo"}' >/dev/null
check "admin completes a REJECTED task -> approved, feedback cleared" "$(j -X PUT -H "$HA" $B/tasks/$SID -d '{"status":"Completed"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.status+"/"+r.reviewStatus+"/"+(r.feedback||"")')" "Completed/approved/"
check "admin reopens an approved task -> reviewStatus none" "$(j -X PUT -H "$HA" $B/tasks/$SID -d '{"status":"Pending"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.status+"/"+r.reviewStatus')" "Pending/none"
check "editing a title does not touch status" "$(j -X PUT -H "$HA" $B/tasks/$SID -d '{"title":"S2"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.title+"/"+r.status')" "S2/Pending"
SUB=$(j -H "$HA" $B/tasks | node -pe 'JSON.parse(require("fs").readFileSync(0)).find(t=>t.reviewStatus==="submitted")._id')
check "admin completes submitted task -> approved" "$(j -X PUT -H "$HA" $B/tasks/$SUB -d '{"status":"Completed"}' | node -pe 'r=JSON.parse(require("fs").readFileSync(0));r.status+"/"+r.reviewStatus')" "Completed/approved"
check "bad status -> 400" "$(code -X PUT -H "$HA" $B/tasks/$SUB -d '{"status":"Done"}')" 400

check "password: wrong current -> 400 (not 401: that would log the user out)" "$(code -X PATCH -H "Authorization: Bearer $TU" $B/auth/password -d '{"currentPassword":"nope","newPassword":"newsecret1"}')" 400
check "password: too short -> 400" "$(code -X PATCH -H "Authorization: Bearer $TU" $B/auth/password -d '{"currentPassword":"secret1","newPassword":"123"}')" 400
check "password: change ok -> 200" "$(code -X PATCH -H "Authorization: Bearer $TU" $B/auth/password -d '{"currentPassword":"secret1","newPassword":"newsecret1"}')" 200
check "password: old one stops working -> 401" "$(code -X POST $B/auth/login -d '{"email":"test@x.com","password":"secret1"}')" 401
check "password: new one works -> 200" "$(code -X POST $B/auth/login -d '{"email":"test@x.com","password":"newsecret1"}')" 200

# A fresh email per run, because a locked key stays locked for 15 minutes.
G="ghost-$(date +%s)@x.com"
for n in 1 2 3 4 5; do L=$(code -X POST $B/auth/login -d "{\"email\":\"$G\",\"password\":\"bad\"}"); done
check "5th failed login is still 401" "$L" 401
check "6th failed login -> 429" "$(code -X POST $B/auth/login -d "{\"email\":\"$G\",\"password\":\"bad\"}")" 429
# 8 guesses at the same moment: only 5 may get through to the password check.
G2="race-$(date +%s)@x.com"; R=$(mktemp)
for n in 1 2 3 4 5 6 7 8; do code -X POST $B/auth/login -d "{\"email\":\"$G2\",\"password\":\"bad\"}" >> $R & done; wait
check "parallel guesses: exactly 3 of 8 blocked" "$(grep -o 429 $R | wc -l | tr -d " ")" 3; rm -f $R
check "other accounts unaffected by the limiter" "$(code -X POST $B/auth/login -d '{"email":"admin@qubenix.ai","password":"admin123"}')" 200

check "deactivated user's old token -> 401" "$(j -X PUT -H "$HA" $B/interns/$NID -d '{"status":"inactive"}' >/dev/null; code -H "Authorization: Bearer $TU" $B/auth/me)" 401
check "delete intern" "$(code -X DELETE -H "$HA" $B/interns/$NID)" 200
check "their task deleted too" "$(code -X DELETE -H "$HA" $B/tasks/$TID)" 404
echo "== $pass passed, $fail failed"
exit $fail
