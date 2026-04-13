import streamlit as st
import pandas as pd
from analysis import parse_chat, split_user_message
from utils import message_frequency_plot


st.set_page_config(page_title="WhatsApp Chat Analyzer", layout="wide")

st.title("📊 WhatsApp Chat Analysis App")
st.write("Upload a WhatsApp exported chat file (.txt)")

uploaded_file = st.file_uploader("Upload WhatsApp chat (.txt)", type=["txt"])

# STOP here until file is uploaded
if uploaded_file is None:
    st.info("Please upload a WhatsApp .txt file to start analysis")
    st.stop()

# Read file safely
try:
    chat_text = uploaded_file.read().decode("utf-8")
except UnicodeDecodeError:
    chat_text = uploaded_file.read().decode("utf-16")

# Parse chat
df = parse_chat(chat_text)
df = split_user_message(df)

st.success("Chat loaded successfully!")

col1, col2 = st.columns(2)

with col1:
    st.metric("Total Messages", len(df))
    st.metric("Total Users", df["user"].nunique())

with col2:
    st.write("### Most Active Users")
    st.bar_chart(df["user"].value_counts())

st.write("### Daily Message Trend")
df["date_only"] = df["datetime"].dt.date
daily_count = df.groupby("date_only").size()
st.line_chart(daily_count)

st.write("### Most Common Words")
fig = message_frequency_plot(df["message"].tolist())
st.pyplot(fig)

