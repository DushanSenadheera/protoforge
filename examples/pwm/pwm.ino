void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  int x = analogRead(A0) / 4;
  analogWrite(11, 255 - x);
  analogWrite(10, 255 - abs(2*x - 255));
  analogWrite(9, x);
  digitalWrite(LED_BUILTIN, x >= 128);
  delay(20);
}
