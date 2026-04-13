import re
import pandas as pd

def parse_chat(chat_text):
    # Supports most WhatsApp date-time formats
    pattern = (
        r"(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}),?\s"
        r"(\d{1,2}:\d{2}(?:\s?[ap]m)?)\s[-–]\s"
    )

    matches = re.split(pattern, chat_text)

    # Remove first empty split if present
    if matches[0].strip() == "":
        matches = matches[1:]

    dates = matches[0::3]
    times = matches[1::3]
    messages = matches[2::3]

    df = pd.DataFrame({
        "date": dates,
        "time": times,
        "raw_message": messages
    })

    df["datetime"] = pd.to_datetime(
        df["date"] + " " + df["time"],
        errors="coerce",
        dayfirst=True
    )

    return df


def split_user_message(df):
    users = []
    messages = []

    for msg in df["raw_message"]:
        if ": " in msg:
            user, text = msg.split(": ", 1)
        else:
            user, text = "System", msg

        users.append(user)
        messages.append(text)

    df["user"] = users
    df["message"] = messages
    return df
