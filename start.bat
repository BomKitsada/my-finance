@echo off
title บันทึกการเงิน - Liquid Glass Dashboard
echo Starting server at http://localhost:3001 ...
start "" http://localhost:3001
node "%~dp0server.js"
pause
