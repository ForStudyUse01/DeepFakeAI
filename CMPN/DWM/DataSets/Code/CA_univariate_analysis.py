import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

# Define column names (A1 to A15 + Class)
cols = [
    "A1", "A2", "A3", "A4", "A5",
    "A6", "A7", "A8", "A9", "A10",
    "A11", "A12", "A13", "A14", "A15",
    "Class"
]

# Load dataset, treat '?' as missing
df = pd.read_csv("crx.data", names=cols, na_values="?")

# ----------------------
# 🔍 Step 1: Missing values check
# ----------------------
print("\nMissing Values Count:")
print(df.isna().sum())

# ----------------------
# 🧹 Step 2: Fill missing values
# ----------------------
df_num = df.select_dtypes(include=['float64', 'int64'])
df_cat = df.select_dtypes(include='object')

# Fill numeric with mean
df_num = df_num.fillna(df_num.mean())

# Fill categorical with mode
for col in df_cat.columns:
    df_cat[col] = df_cat[col].fillna(df_cat[col].mode()[0])

# Merge cleaned data
df_cleaned = pd.concat([df_num, df_cat], axis=1)

print("\nAfter Cleaning:")
print(df_cleaned.isna().sum())

# ----------------------
# 📊 Step 3: Univariate Visualizations
# ----------------------

# A4 – categorical
plt.figure(figsize=(6, 4))
sns.countplot(x='A4', data=df_cleaned)
plt.title('Distribution of A4')
plt.show()

# A3 – numeric
plt.figure(figsize=(8, 4))
sns.histplot(df_cleaned['A3'], bins=20, kde=True)
plt.title('Distribution of A3')
plt.xlabel('A3')
plt.show()

# Class – + (Approved) / - (Denied)
plt.figure(figsize=(5, 4))
sns.countplot(x='Class', data=df_cleaned)
plt.title('Credit Approval Class Distribution')
plt.show()
    