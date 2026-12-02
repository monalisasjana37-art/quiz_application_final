const playerName = localStorage.getItem("playerName") || getUser()?.name;
const errorMsg = document.getElementById("errorMsg");
const buttons = document.querySelectorAll(".category-btn");

// Check if player name exists
if (!playerName || playerName.trim() === "") {

    errorMsg.textContent = "Please log in first to start a quiz!";

    // Disable all category buttons
    buttons.forEach(button => {
        button.disabled = true;
    });

    // Redirect to Login after 1.5 seconds
    setTimeout(() => {
        window.location.href = "login.html";
    }, 1500);

} else {

    // Category Selection
    buttons.forEach((button) => {

        button.addEventListener("click", () => {

            const category = button.dataset.category;

            localStorage.setItem("selectedCategory", category);
            localStorage.removeItem("currentQuestion");
            localStorage.removeItem("score");
            localStorage.removeItem("userAnswers");

            window.location.href = "quiz.html";

        });

    });

}