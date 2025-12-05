import requests

url = "https://api.movider.co/v1/sms"

payload = {
    "api_key": "35B1zmOtz8zFq1XLW1EoB26wUKD",
    "api_secret": "nkXWjUY3SunDHBKTuYjYopPnfjtsLwGwA2nNySoA",
    "to": "639999275210",
    "callback_method": "POST",
    "text": "hello"
}
headers = {
    "accept": "application/json",
    "content-type": "application/x-www-form-urlencoded"
}

response = requests.post(url, data=payload, headers=headers)

print(response.text)