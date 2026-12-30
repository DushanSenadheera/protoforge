void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  static int last = -1;
  int level = digitalRead(2);
  if (level != last) {
    digitalWrite(7, level);
    digitalWrite(8, !level);
    if (level == LOW) {
      Serial.println("Pressed");
    } else {
      Serial.println("Released");
    }
    last = level;
  }
}
