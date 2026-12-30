void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
}

void loop() {
  int light = (analogRead(A0) * 100L + 511) / 1023;
  Serial.print("Light=");
  Serial.println(light);
  bool on = light < 30;
  digitalWrite(7, on);
  Serial.print("Lamp=");
  Serial.println(on);
  delay(200);
}
