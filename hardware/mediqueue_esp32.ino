#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_MLX90614.h>

const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Use your backend machine IP, not localhost, when the ESP32 is on Wi-Fi.
const char* SERVER_BASE_URL = "http://192.168.1.10:8001";
const char* DEVICE_ID = "ESP32-ROOM-1";

const int HEART_SENSOR_PIN = 34;
const int HEART_THRESHOLD = 1850;
const unsigned long TEMP_POST_INTERVAL_MS = 2500;
const unsigned long HEART_SAMPLE_WINDOW_MS = 15000;
const unsigned long WIFI_RETRY_DELAY_MS = 4000;
const unsigned long WIFI_CONNECT_TIMEOUT_MS = 20000;
const unsigned long HTTP_TIMEOUT_MS = 5000;

Adafruit_MLX90614 mlx = Adafruit_MLX90614();

enum DeviceMode {
  MODE_TEMPERATURE,
  MODE_HEARTRATE
};

DeviceMode currentMode = MODE_TEMPERATURE;
unsigned long lastTempPostAt = 0;

bool hasPlaceholderConfig(const char* value, const char* placeholderFragment) {
  return String(value).indexOf(placeholderFragment) >= 0;
}

void printConfigurationWarnings() {
  if (hasPlaceholderConfig(WIFI_SSID, "YOUR_WIFI")) {
    Serial.println("Update WIFI_SSID before uploading.");
  }

  if (hasPlaceholderConfig(WIFI_PASSWORD, "YOUR_WIFI")) {
    Serial.println("Update WIFI_PASSWORD before uploading.");
  }

  if (String(SERVER_BASE_URL).indexOf("192.168.1.10") >= 0) {
    Serial.println("Update SERVER_BASE_URL to your backend LAN IP.");
  }
}

bool ensureWifi() {
  if (WiFi.status() == WL_CONNECTED) {
    return true;
  }

  WiFi.mode(WIFI_STA);
  Serial.print("Connecting to Wi-Fi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  unsigned long startedAt = millis();

  while (WiFi.status() != WL_CONNECTED && millis() - startedAt < WIFI_CONNECT_TIMEOUT_MS) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("Connected. ESP32 IP: ");
    Serial.println(WiFi.localIP());
    return true;
  }

  Serial.println("Wi-Fi connection failed. Check SSID/password or router availability.");
  WiFi.disconnect(true, true);
  delay(WIFI_RETRY_DELAY_MS);
  return false;
}

float readTemperatureF() {
  return mlx.readObjectTempF();
}

bool looksLikeHumanTemperature(float tempF) {
  return tempF >= 90.0 && tempF <= 110.0;
}

bool postTemperature(float tempF) {
  if (!ensureWifi()) {
    return false;
  }

  WiFiClient client;
  HTTPClient http;
  String url = String(SERVER_BASE_URL) + "/api/device/temperature";
  if (!http.begin(client, url)) {
    Serial.println("Unable to start HTTP client for temperature upload.");
    return false;
  }

  http.setTimeout(HTTP_TIMEOUT_MS);
  http.addHeader("Content-Type", "application/json");

  String payload = "{\"deviceId\":\"" + String(DEVICE_ID) + "\",\"temperature\":" + String(tempF, 2) + "}";
  int code = http.POST(payload);
  String response = code > 0 ? http.getString() : http.errorToString(code);

  Serial.print("Temperature POST code: ");
  Serial.println(code);
  Serial.print("Temperature payload: ");
  Serial.println(payload);
  Serial.println(response);

  http.end();

  if (code == 200) {
    currentMode = MODE_HEARTRATE;
    return true;
  }

  return false;
}

int measureHeartRateBpm() {
  unsigned long startAt = millis();
  unsigned long lastBeatAt = 0;
  bool wasAboveThreshold = false;

  const int maxBeats = 12;
  int bpmSamples[maxBeats];
  int bpmCount = 0;

  while (millis() - startAt < HEART_SAMPLE_WINDOW_MS) {
    int signal = analogRead(HEART_SENSOR_PIN);
    bool isAboveThreshold = signal > HEART_THRESHOLD;

    if (isAboveThreshold && !wasAboveThreshold) {
      unsigned long now = millis();

      if (lastBeatAt > 0) {
        unsigned long interval = now - lastBeatAt;

        if (interval > 300 && interval < 2000) {
          int bpm = 60000 / interval;

          if (bpm >= 40 && bpm <= 180 && bpmCount < maxBeats) {
            bpmSamples[bpmCount++] = bpm;
            Serial.print("Beat detected. BPM sample: ");
            Serial.println(bpm);
          }
        }
      }

      lastBeatAt = now;
    }

    wasAboveThreshold = isAboveThreshold;
    delay(10);
  }

  if (bpmCount < 3) {
    return -1;
  }

  long total = 0;
  for (int i = 0; i < bpmCount; i++) {
    total += bpmSamples[i];
  }

  return total / bpmCount;
}

bool postHeartRate(int bpm) {
  if (!ensureWifi()) {
    return false;
  }

  WiFiClient client;
  HTTPClient http;
  String url = String(SERVER_BASE_URL) + "/api/device/heartrate";
  if (!http.begin(client, url)) {
    Serial.println("Unable to start HTTP client for heart-rate upload.");
    return false;
  }

  http.setTimeout(HTTP_TIMEOUT_MS);
  http.addHeader("Content-Type", "application/json");

  String payload = "{\"deviceId\":\"" + String(DEVICE_ID) + "\",\"heartRate\":" + String(bpm) + ",\"isFinal\":true}";
  int code = http.POST(payload);
  String response = code > 0 ? http.getString() : http.errorToString(code);

  Serial.print("Heart rate POST code: ");
  Serial.println(code);
  Serial.print("Heart rate payload: ");
  Serial.println(payload);
  Serial.println(response);

  http.end();

  if (code == 200) {
    currentMode = MODE_TEMPERATURE;
    return true;
  }

  return false;
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  printConfigurationWarnings();

  Wire.begin();
  if (!mlx.begin()) {
    Serial.println("MLX90614 not found. Check wiring.");
    while (true) {
      delay(1000);
    }
  }

  analogReadResolution(12);
  pinMode(HEART_SENSOR_PIN, INPUT);

  ensureWifi();
  Serial.println("Mediqueue ESP32 device is ready.");
}

void loop() {
  if (!ensureWifi()) {
    delay(500);
    return;
  }

  if (currentMode == MODE_TEMPERATURE) {
    if (millis() - lastTempPostAt >= TEMP_POST_INTERVAL_MS) {
      lastTempPostAt = millis();

      float tempF = readTemperatureF();
      Serial.print("Temperature F: ");
      Serial.println(tempF);

      if (looksLikeHumanTemperature(tempF)) {
        postTemperature(tempF);
      } else {
        Serial.println("No valid human temperature detected yet.");
      }
    }
  } else {
    Serial.println("Heart-rate mode started. Ask patient to place finger/wrist on sensor.");
    int bpm = measureHeartRateBpm();

    if (bpm > 0) {
      Serial.print("Final BPM: ");
      Serial.println(bpm);
      postHeartRate(bpm);
    } else {
      Serial.print("Heart sensor raw value: ");
      Serial.println(analogRead(HEART_SENSOR_PIN));
      Serial.println("Unable to get stable BPM. Retrying.");
      delay(2000);
    }
  }

  delay(100);
}
