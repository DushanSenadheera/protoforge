void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
}

void loop() {
  int moisture = (analogRead(A0) * 100L + 511) / 1023;
  Serial.print("Moisture=");
  Serial.println(moisture);
  bool on = moisture < 30;
  digitalWrite(7, on);
  Serial.print("Lamp=");
  Serial.println(on);
  delay(200);
}
