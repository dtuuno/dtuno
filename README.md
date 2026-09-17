# Project 09 - UnoWithpSpaces

# Abstract
This project implements a multiplayer Uno game using a client–server architecture. 
The game is implemented as a turn-based system, where all communication and 
coordination between players are handled through tuple spaces. Different 
implementations of tuple spaces have been chosen to fit the coordination requirements 
of the game. For example, the deck is implemented as a `RandomSpace`, allowing cards to 
be drawn nondeterministically using blocking `get()` operations. In addition, individual 
player spaces are used to store private player information such as cards and 
attempted plays. This separation of shared and private tuple spaces reduces the 
possibility of cheating.

The server is implemented as the single source of truth and is responsible for 
maintaining the global game state. Clients interact with the server by submitting 
actions through tuple spaces, while the server validates these actions before 
updating the shared state. This ensures that all clients observe a consistent 
game state and prevents clients from introducing illegal state changes.

The focus of the implementation has been to learn and apply tuple spaces as a 
coordination mechanism and to challenge our understanding of concurrent and 
distributed programming. For this reason, development efforts were prioritized 
toward game functionality and coordination logic rather than user interface features. 
The increasing number of game features adds complexity to the responsibilities of the 
tuple spaces and to the coordination of multiple concurrently executing processes, 
which must behave correctly in the presence of concurrency.

# Contributors
Project contributors:
* Elias (s235125@dtu.dk, elias@takefive.dk)
* Emil (s235096@dtu.dk, emsa@ooono.dk)
* Frederik (s235117@dtu.dk, frederik.bastrup@gmail.com)

Contributions:
* Design of main coordination aspects: Elias, Emil and Frederik
* Coding of main coordination aspects: Elias, Emil and Frederik
* Documentation (this README file): Elias, Emil and Frederik
* Videos: Elias, Emil and Frederik
* UI: Elias, Emil and Frederik
* Coding the Uno logic: Elias, Emil and Frederik

# Demo video
Demo video showing POV of single player: https://youtu.be/sT-mtBmenxA

Running on multiple computers video: https://youtu.be/aQ0bQC0QTu4

# Main coordination challenge
We designed our server to be state-based, and as such it listens only for specific tuples during specific states.
An example of this selective listening can be found when a player’s turn starts. A player must either play a card 
or draw a card. There is therefore no point in listening for the "endTurn" request during this phase.

One of our main coordination challenges was keeping track of which tuples to listen for, as well as deciding how to 
handle them when they arrived. Using the state-machine pattern allowed us to maintain a clear overview of which tuples 
were expected in which spaces during any given state. A state-based pattern would also have allowed for easy unit 
testing, as each state could be tested independently.

To make our application, and server, as efficient as possible
(despite being written in Java), we used blocking calls when listening for user input from clients.
This approach quickly leads to a large number of threads being created, which can become a significant problem at scale.
We nevertheless chose this approach due to its efficiency and simplicity.

Some of our early bugs stemmed from not properly terminating and joining threads. As the game progressed,
the probability of a card being rejected by the server increased. After ensuring that threads were properly exited,
this issue disappeared. One could argue that using a thread pool would be both safer and more efficient.

![StateDiagram Image](docs/StateDiagram.png)

The diagram above shows how the game transitions through its different states. The first state a player enters is always the `LobbyState`.
In this state, the server listens for joining players, chat messages, and a start signal. Once the start signal is received,
the game transitions to `StartTurnState`. This state does not listen for any tuples, but instead determines which state should follow.

Based on the player’s cards, the game transitions to `PlayCardState`, `DrawState`, or `DrawCardsPlayedState`.
If the top card in the discard pile is a draw card, the game transitions to the aptly named `DrawCardsPlayedState`,
where the player may either draw cards or play another draw card if possible.
If the top card is not a draw card, the game transitions to either `PlayCardState` or `DrawState`, depending on whether the player has playable cards.

When a player enters `DrawState`, they remain there until they draw a playable card, after which they are moved to `PlayCardState`.
The player remains in `PlayCardState` until a card is played and a win check has been completed.
After a card has been played in either `PlayCardState` or `DrawCardsPlayedState`, the game transitions to `SequentialPlayState`.

`SequentialPlayState` allows the player to play multiple cards in sequence and listens for the player calling Uno.
The player remains in this state until an "endTurn" request is received. A win check is then performed,
and if the player has not won, the game transitions to `EndTurnState`.

`EndTurnState` is responsible for updating the current turn and direction based on the cards played.
Once this is complete, the game transitions back to `StartTurnState` and notifies the next player.

![SpaceDiagram Image](docs/SpaceDiagram.png)

To prevent cheating, we designed the system to be cheater-resistant, assuming the server host is trusted.
This was achieved by storing player cards in private tuple spaces (Lecture 03), shared only between the server and the corresponding client.
This design also allows the server to send animation actions to clients, such as when another player draws or plays a card. 
Initially, we considered sending animation actions through a shared space. While feasible, this raised questions such as
“Who should remove the animation tuple?” and “Should player identifiers be added to each tuple?”.
Given our focus on security and clarity, we instead moved animation actions into each player’s private space.

This design follows the producer–consumer coordination pattern (Lecture 02 & Lecture 06),
with the server producing animation actions and the client consuming them.
It also resembles a request–response pattern (Lecture 04), where clients submit requests to play or draw cards,
and the server responds by validating the action before producing the corresponding animation.

Using states also allowed us to implement branching, where the server listens for multiple possible requests and transitions
to the next state depending on which request arrives. This also made it possible to cleanly shut down processes between states,
preventing race conditions caused by lingering threads.

Uno is a non-deterministic game, meaning players may encounter different choices during gameplay.
While one might argue that Uno consists mainly of convergent choices leading to the next player’s turn,
the game is better described as a mix of divergent choices and forced sequences.
Some actions are mandatory, while others allow player choice. Each action affects the global game state and,
eventually, leads to a winner.

# Installation
**Requirements**
- JSpace installed as mvn package
- JDK 21 (the Maven build compiles against Java 21 and bundles JavaFX + jSpace dependencies; see `pom.xml:33-80`).
- Apache Maven 3.8+.
- Network access between the server host and every player on TCP port 19999 (the tuple-space gate uses that port by default).

**Steps**
1. Clone or download this repository, then open a terminal in its root directory.
2. Pull the dependencies and produce the runnable jar:
   ```
   mvn clean package
   ```
3. Start the tuple-space server (keep it running so players can join):
   ```
   java -jar target/unoWithpSpaces-1.0-SNAPSHOT-jar-with-dependencies.jar server
   ```
   The server listens on `tcp://0.0.0.0:19999/?keep`.
4. Point clients to the machine that runs the server by editing the `URI` constant in menuController (e.g., set it to `tcp://localhost:19999/` for local
   testing) and rebuilding.
5. Launch the JavaFX client on each player’s machine:
   ```
   mvn javafx:run
   ```
   You can also run the packaged jar without the `server` argument if your JAVA_HOME exposes the JavaFX runtime.
6. Repeat the previous step for every player. Once everyone is connected, use the UI to create or join a lobby and start the match.

## Our Interpretation of the Uno Rules

Uno is often played with house rules, and many groups do not strictly follow the official rule set.  
For this project, we have therefore chosen to implement what we consider to be a consistent and enjoyable rule set, which also facilitates advanced coordination patterns using tuple spaces.

### 1. Standard Card Play Rules

We follow the standard Uno rules for numbered cards (0–9):

- As the first card of a turn, a player may play a card that:
    - Matches the **color**, or
    - Matches the **number**, or
    - Matches **both**
- If no legal card is available, the player must draw cards until a legal play is possible.

### 2. Sequential Play

Players are not limited to playing a single card per turn.

- **Sequential play** allows a player to play multiple cards in the same turn.
- A sequential play is legal if the **value of the card matches the previously played card**, regardless of color.
    - Example: If the first card played is a blue 2, the player may follow up with a red 2, and then a green 2.
- Sequential play is allowed for **all card types**, including:
    - Number cards
    - Skip
    - Reverse
    - +2
    - +4
    - Change color

### 3. Draw Cards (+2 and +4)

- Sequential plays of **+2** cards increase the number of cards the next player must draw by **+2 per card**.
- The same stacking rule applies to **+4** cards.
- If a player starts their turn with cards pending to be drawn due to previous plays:
    - They may either **draw the required number of cards**, or
    - **play a matching draw card** (+2 or +4, depending on the previous card).
- Playing a matching draw card increases the total draw count and passes the obligation to the next player.

### 4. Drawing Rules

- When forced to draw cards, the player presses **“Draw card”**, and the full required amount is drawn at once.
- After drawing due to a draw card, the player’s turn is **skipped**.
- Drawing is **unlimited** if a player has no legal move:
    - If a player cannot make a legal play at the start of their turn, they must draw cards until they can.
    - Once a legal card is drawn, the player is **forced to play it**.
    - After playing the forced card, sequential play may continue if legal.

### 5. Skip and Reverse Rules

- In a **1v1 game**, a reverse card acts as a skip, which follows standard Uno rules.
- Skips can stack:
    - Playing multiple skip cards can result in the player skipping themselves.
    - Example: In a 1v1 game, if two skip cards are played in sequence and the turn ends, the opponent will take the next turn.

### 6. Uno Call and Penalty

- When a player reaches **one card**, they must press **Uno**:
    - Before ending their turn, or
    - Before playing their final card if they win via sequential play.
- If a player fails to call Uno, they receive a penalty of **drawing two cards**.

### 7. Mandatory and Optional Plays

- Players are **not required to play all possible cards**:
    - Example: If a player has three +2 cards, they may choose to play only two and end their turn.
- However:
    - If a player has **only one legal card**, they are **forced to play it**.

# References 
https://alexder.itch.io/uno-card-game-asset-pack - All card assets fetched from here
https://en.wikipedia.org/wiki/Uno_(card_game) - Used for ruleset  
Slides from the lectures