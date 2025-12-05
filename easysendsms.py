import requests

url = "https://restapi.easysendsms.app/v1/rest/sms/balance"

payload = {
    "username": "stepstepuxn3w2025",
    "password": "RRJ15YiP"
}

headers = {
    "Content-Type": "application/x-www-form-urlencoded"
}

response = requests.post(url, data=payload, headers=headers, timeout=None)

print(response.text)
