void setup() {
  pinMode(9, OUTPUT);
  pinMode(2, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int x = analogRead(A0);
  int y = analogRead(A1);
  int pulse = map(x, 0, 1023, 1000, 2000);
  if (digitalRead(2) == LOW) {
    pulse = 1500;
  }
  digitalWrite(9, HIGH);
  delayMicroseconds(pulse);
  digitalWrite(9, LOW);
  Serial.print(x);
  Serial.print(", ");
  Serial.println(y);
  delay(18);
}
