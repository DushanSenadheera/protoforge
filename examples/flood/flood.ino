void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
}

void loop() {
  int rain = (analogRead(A0) * 100L + 511) / 1023;
  Serial.print("Rain=");
  Serial.println(rain);
  int water = (analogRead(A1) * 100L + 511) / 1023;
  Serial.print("Water=");
  Serial.println(water);
  bool on = rain > 60 || water > 85;
  digitalWrite(7, on);
  Serial.print("Alarm=");
  Serial.println(on);
  delay(200);
}
