# Mediqueue Hardware Integration

This project already expects an ESP32 device to send:

- `POST /api/device/temperature`
- `POST /api/device/heartrate`

The included sketch in `hardware/mediqueue_esp32.ino` is written for:

- ESP32
- MLX90614 infrared temperature sensor
- Analog pulse/heart-rate sensor connected to `GPIO34`

## Wiring

### MLX90614 to ESP32

- `VIN` -> `3V3`
- `GND` -> `GND`
- `SCL` -> `GPIO22`
- `SDA` -> `GPIO21`

### Analog pulse sensor to ESP32

- `VCC` -> `3V3`
- `GND` -> `GND`
- `SIG` -> `GPIO34`

## Arduino IDE libraries

Install these from Library Manager:

- `Adafruit MLX90614 Library`
- `Adafruit BusIO`

## Important configuration

Edit these values in the sketch before uploading:

- `WIFI_SSID`
- `WIFI_PASSWORD`
- `SERVER_BASE_URL`
- `DEVICE_ID`

`DEVICE_ID` must match the value entered in the patient kiosk form.

`SERVER_BASE_URL` must use the backend machine's LAN IP, for example:

`http://192.168.1.10:8001`

Do not use `http://localhost:8001` on the ESP32.
