# Functional Design Questions

The rules of the online game are settled in the requirements. These questions are about what people see. The pictures are samples, drawn over the real page. They are in `pictures/`.

## Q1. [Product owner] What does a visitor see first?

The local game may cost at most one extra click (FR42.2).

A. A choice of two: "Play together online" and "Play on this computer" (`first-page-a.jpg`)
B. The page as it is now, with a bar above it for starting an online game (`first-page-b.jpg`)
X. Other (please specify)

[Answer]: A. A choice of two: "Play together online" and "Play on this computer"

## Q2. [Product owner] What does the "Your move" alert say?

It appears after 10 seconds, on that player's own screen only. After 30 seconds the computer takes over.

A. "Your move, Jo! The computer takes over in 14 seconds", counting down (`board-player-countdown.jpg`)
B. "Your move, Jo!", and the countdown only in the last 10 seconds
C. "Your move, Jo!", without a countdown (`board-player-calm.jpg`)
X. Other (please specify)

[Answer]: B. "Your move, Jo!", and the countdown only in the last 10 seconds

## Q3. [Product owner] Is it clear who is away?

The face fades, the edge becomes dashed, and a dark label with a moon says "Away" (`board-facilitator.jpg`). The facilitator also gets a message with the name.

A. Yes, build it like this
B. Make it stand out more
X. Other (please specify)

[Answer]: A. Yes, build it like this

## Q4. [Product owner] Do the lobby and the facilitator's bar work for you?

The pictures are `lobby-facilitator.jpg`, `lobby-player.jpg` and `board-facilitator.jpg`.

A. Yes, build them like this
B. Change something
X. Other (please specify)

[Answer]: A. Yes, build them like this
