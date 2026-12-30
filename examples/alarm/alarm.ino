void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
  pinMode(2, INPUT);
}

void loop() {
  int motion = digitalRead(2);
  Serial.print("Motion=");
  Serial.println(motion);
  bool on = motion;
  digitalWrite(7, on);
  Serial.print("Alarm=");
  Serial.println(on);
  delay(200);
}
