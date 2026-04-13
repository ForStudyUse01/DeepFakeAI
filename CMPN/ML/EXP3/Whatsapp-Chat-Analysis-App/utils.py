import matplotlib.pyplot as plt
from collections import Counter

def message_frequency_plot(messages):
    words = []

    for msg in messages:
        for word in msg.lower().split():
            if word.isalpha():
                words.append(word)

    common_words = Counter(words).most_common(20)

    labels = [item[0] for item in common_words]
    values = [item[1] for item in common_words]

    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar(labels, values)
    ax.set_title("Most Common Words")
    ax.set_xlabel("Words")
    ax.set_ylabel("Frequency")
    ax.tick_params(axis="x", rotation=45)

    return fig
