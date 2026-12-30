void setup() {
  Serial.begin(9600);
}

void loop() {
  int temp = (analogRead(A0) * 500L + 512) / 1024 - 50;
  Serial.print("Temp C=");
  Serial.println(temp);
  int humidity = (analogRead(A1) * 100L + 511) / 1023;
  Serial.print("Humidity=");
  Serial.println(humidity);
  delay(200);
}
