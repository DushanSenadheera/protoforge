void setup() {
  Serial.begin(9600);
}

void loop() {
  static int previous = -1;
  int level = analogRead(A0);
  if (level != previous) {
    Serial.print("A0 = ");
    Serial.println(level);
    previous = level;
  }
  delay(20);
}
