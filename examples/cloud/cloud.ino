// Connect from the Wi-Fi tab. D7 follows successful deliveries or a remote 0/1.
const byte lamp = 7;
unsigned long lastSample = 0;
char line[32];
byte used = 0;

void setup() {
  Serial.begin(9600);
  pinMode(lamp, OUTPUT);
}

void loop() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') {
      line[used] = 0;
      bool delivered = strncmp(line, "HTTP 2", 6) == 0;
      digitalWrite(lamp, delivered && !strstr(line, " 0") ? HIGH : LOW);
      Serial.print("Reply: ");
      Serial.println(line);
      used = 0;
    } else if (used < sizeof(line) - 1) {
      line[used++] = c;
    }
  }
  if (millis() - lastSample >= 500) {
    lastSample = millis();
    int temp = (analogRead(A0) * 500L + 512) / 1024 - 50;
    Serial.print("Temperature=");
    Serial.println(temp);
  }
}
