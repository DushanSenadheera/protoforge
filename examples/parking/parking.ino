void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
  pinMode(2, INPUT);
  pinMode(3, OUTPUT);
}

void loop() {
  digitalWrite(3, LOW);
  delayMicroseconds(2);
  digitalWrite(3, HIGH);
  delayMicroseconds(12);
  digitalWrite(3, LOW);
  unsigned long echo = pulseIn(2, HIGH, 30000UL);
  int distance = (echo + 29) / 58;
  Serial.print("Distance cm=");
  Serial.println(distance);
  bool on = distance > 0 && distance < 30;
  digitalWrite(7, on);
  Serial.print("Alarm=");
  Serial.println(on);
  delay(200);
}
