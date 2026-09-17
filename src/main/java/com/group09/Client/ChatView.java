package com.group09.Client;

import com.group09.Client.Model.ChatMessage;
import javafx.collections.FXCollections;
import javafx.collections.ListChangeListener;
import javafx.collections.ObservableList;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Parent;
import javafx.scene.control.*;
import javafx.scene.layout.*;
import javafx.scene.paint.Color;
import javafx.scene.text.Font;

public class ChatView {

    private final VBox root;
    private final ObservableList<ChatMessage> messages;

    private final ListView<ChatMessage> listView;
    private final TextField input;
    private final Button send;

    public ChatView(MenuController menuController) {
        messages = FXCollections.observableArrayList();
        menuController.keepChatUpdated(messages);

        Label title = new Label("Chat");
        title.setTextFill(UIConstants.TEXT_PRIMARY);
        title.setFont(Font.font(UIConstants.FONT_PRIMARY, 16));

        listView = new ListView<>(messages);
        listView.setFocusTraversable(false);
        listView.setCellFactory(lv -> new BubbleCell(menuController));

        listView.setBackground(new Background(new BackgroundFill(
                Color.WHITE, CornerRadii.EMPTY, Insets.EMPTY
        )));
        listView.setStyle(
                "-fx-control-inner-background: white;" +
                        "-fx-background-color: white;"
        );
        listView.setPlaceholder(new Label("Master has not send Dobby any messages :("));

        input = new TextField();
        input.setPromptText("Type a message...");
        input.setOnAction(e -> sendMessage(menuController));

        send = new Button("Send");
        send.setOnAction(e -> sendMessage(menuController));

        HBox inputBox = new HBox(8, input, send);
        inputBox.setAlignment(Pos.CENTER_RIGHT);
        HBox.setHgrow(input, Priority.ALWAYS);

        VBox.setVgrow(listView, Priority.ALWAYS);

        root = new VBox(10, title, listView, inputBox);
        root.setPadding(new Insets(10));

        messages.addListener((ListChangeListener<ChatMessage>) c -> {
            if (!messages.isEmpty()) {
                listView.scrollTo(messages.size() - 1);
            }
        });
    }

    public Parent getRoot() {
        return root;
    }

    public ObservableList<ChatMessage> getMessages() {
        return messages;
    }

    private void sendMessage(MenuController menuController) {
        String text = input.getText();
        if (text == null) return;

        text = text.trim();
        if (text.isEmpty()) return;

        menuController.sendChat(text);
        input.clear();
    }

    private static class BubbleCell extends ListCell<ChatMessage> {

        private final MenuController menuController;

        public BubbleCell(MenuController menuController) {
            this.menuController = menuController;
            setBackground(new Background(new BackgroundFill(
                    Color.WHITE, CornerRadii.EMPTY, Insets.EMPTY
            )));
        }

        @Override
        protected void updateItem(ChatMessage item, boolean empty) {
            super.updateItem(item, empty);

            setBackground(new Background(new BackgroundFill(
                    Color.WHITE, CornerRadii.EMPTY, Insets.EMPTY
            )));

            if (empty || item == null) {
                setText(null);
                setGraphic(null);
                return;
            }

            boolean isMine = item.sender != null
                    && menuController.getPlayerName() != null
                    && item.sender.equals(menuController.getPlayerName());

            Color bubbleColor = isMine ? Color.web("#2f80ed") : Color.web("#d9d9d9");
            Color textColor = isMine ? Color.WHITE : Color.BLACK;

            Label messageLabel = new Label(item.message);
            messageLabel.setWrapText(true);
            messageLabel.setMaxWidth(380);
            messageLabel.setPadding(new Insets(10));
            messageLabel.setFont(Font.font(UIConstants.FONT_PRIMARY, 14));
            messageLabel.setTextFill(textColor);
            messageLabel.setBackground(new Background(new BackgroundFill(
                    bubbleColor, new CornerRadii(16), Insets.EMPTY
            )));

            Label senderLabel = new Label(item.sender);
            senderLabel.setTextFill(Color.BLACK);
            senderLabel.setFont(Font.font(UIConstants.FONT_PRIMARY, 11));
            senderLabel.setPadding(new Insets(2, 8, 0, 8));

            VBox bubble = new VBox(2, messageLabel, senderLabel);
            bubble.setAlignment(isMine ? Pos.CENTER_RIGHT : Pos.CENTER_LEFT);

            HBox row = new HBox(bubble);
            row.setAlignment(isMine ? Pos.CENTER_RIGHT : Pos.CENTER_LEFT);
            row.setPadding(new Insets(4, 0, 4, 0));

            setGraphic(row);
            setText(null);
        }
    }
}
