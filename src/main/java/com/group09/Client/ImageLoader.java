package com.group09.Client;

import com.group09.Uno.Card;
import com.group09.Uno.Color;
import javafx.scene.image.Image;

import java.io.InputStream;
import java.util.Locale;

public class ImageLoader {

    public static Image loadCardImage(Card card) {
        String fileName = toAssetFileName(card);
        InputStream is = openResource("/Assets/" + fileName);

        if (is == null) {
            throw new IllegalStateException("Card image not found on classpath: " + fileName);
        }
        return new Image(is);
    }

    private static String toAssetFileName(Card card) {
        if (card == null) {
            return "Deck.png";
        }

        String color = toTitleCase(card.color.name());

        String valuePart = switch (card.value) {
            case ZERO -> "0";
            case ONE -> "1";
            case TWO -> "2";
            case THREE -> "3";
            case FOUR -> "4";
            case FIVE -> "5";
            case SIX -> "6";
            case SEVEN -> "7";
            case EIGHT -> "8";
            case NINE -> "9";

            case SKIP -> "Skip";
            case REVERSE -> "Reverse";
            case DRAW_TWO -> "Draw";
            case CHOOSE_COLOR -> "Wild";
            case DRAW_FOUR -> "Wild_Draw";
        };

        if (card.color == Color.BLACK) {
            return valuePart + ".png";
        }

        return color + "_" + valuePart + ".png";
    }

    private static String toTitleCase(String enumName) {
        String lower = enumName.toLowerCase(Locale.ROOT);
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    private static InputStream openResource(String absoluteClasspathPath) {
        return ImageLoader.class.getResourceAsStream(absoluteClasspathPath);
    }
}
