float waste_values[] = {68, 112, 54, 139, 87, 121, 73, 98, 65, 145};
int i = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("Food Waste Detection System Ready");
}

void loop() {
  Serial.println("Scanning plate...");
  delay(1500);

  Serial.print("Food Waste: ");
  Serial.print(waste_values[i]);
  Serial.println(" g");

  i = (i + 1) % 10;

  delay(4000);
}
