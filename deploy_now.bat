@echo off
cd /d C:\Users\israe\Downloads\firebase-deploy
call firebase deploy --only hosting
git push
pause
