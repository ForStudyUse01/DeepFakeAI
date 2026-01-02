import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Load dataset (replace with correct path if needed)
cols = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8',
        'A9', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15', 'Class']
df = pd.read_csv("crx.data", names=cols, na_values="?")

# Handle missing values (you can choose any method)
df.fillna(df.mode().iloc[0], inplace=True)

# Univariate Numeric (Histogram)
numeric_cols = ['A2', 'A3', 'A8', 'A11', 'A14', 'A15']
for col in numeric_cols:
    plt.figure(figsize=(6, 4))
    plt.hist(df[col], bins=20, color='skyblue', edgecolor='black')
    plt.title(f'Histogram of {col}')
    plt.xlabel(col)
    plt.ylabel('Frequency')
    plt.grid(True)
    plt.tight_layout()
    plt.show()

# Univariate Categorical (Count Plots)
categorical_cols = ['A1', 'A4', 'A5', 'A6', 'A7', 'A9', 'A10', 'A12', 'A13', 'Class']
for col in categorical_cols:
    plt.figure(figsize=(6, 4))
    sns.countplot(data=df, x=col, palette='pastel')
    plt.title(f'Count plot of {col}')
    plt.xlabel(col)
    plt.ylabel('Count')
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.show()
