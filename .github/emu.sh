adb install android/app/build/outputs/apk/debug/app-debug.apk
run(){ adb logcat -c; adb shell am start -n com.mswar.game/.MainActivity; sleep $2
  out=$(adb logcat -d | grep -E "MSWAR|Uncaught|FATAL|AndroidRuntime" | sed -E 's/^.{19}[0-9 ]+//' | head -20 | sed ':a;N;$!ba;s/\n/%0A/g'); echo "::notice title=$1::$out"; adb shell am force-stop com.mswar.game; }
run first 150
run second 90
