document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let messageTimeout;

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    clearTimeout(messageTimeout);
    messageTimeout = setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function renderParticipants(section, activityName, activity, spotsLeft) {
    section.replaceChildren();

    const participantsHeading = document.createElement("h5");
    participantsHeading.textContent = "Participants";
    section.appendChild(participantsHeading);

    if (activity.participants.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.className = "no-participants";
      emptyMessage.textContent = "No participants yet.";
      section.appendChild(emptyMessage);
      return;
    }

    const participantsList = document.createElement("ul");
    participantsList.className = "participants-list";

    activity.participants.forEach((participant) => {
      const listItem = document.createElement("li");
      const participantName = document.createElement("span");
      participantName.className = "participant-name";
      participantName.textContent = participant;
      listItem.appendChild(participantName);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "delete-participant";
      deleteButton.setAttribute("aria-label", `Unregister ${participant} from ${activityName}`);
      deleteButton.title = "Unregister participant";

      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 16 16");
      icon.setAttribute("aria-hidden", "true");
      const iconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      iconPath.setAttribute("d", "M3 4.5h10M6 4.5V3h4v1.5m2-0 0.7 9H4.3l.7-9m2.5 2v4m3-4v4");
      icon.appendChild(iconPath);
      deleteButton.appendChild(icon);

      deleteButton.addEventListener("click", async () => {
        deleteButton.disabled = true;
        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/signup?email=${encodeURIComponent(participant)}`,
            { method: "DELETE" }
          );
          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.detail || "Unable to unregister participant");
          }

          activity.participants.splice(activity.participants.indexOf(participant), 1);
          spotsLeft.textContent = `${activity.max_participants - activity.participants.length} spots left`;
          renderParticipants(section, activityName, activity, spotsLeft);
          showMessage(result.message, "success");
        } catch (error) {
          showMessage(error.message || "Failed to unregister participant. Please try again.", "error");
          console.error("Error unregistering participant:", error);
          deleteButton.disabled = false;
        }
      });

      listItem.appendChild(deleteButton);
      participantsList.appendChild(listItem);
    });

    section.appendChild(participantsList);
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.replaceChildren(activitySelect.options[0]);

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="spots-left">${spotsLeft} spots left</span></p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";
        renderParticipants(participantsSection, name, details, activityCard.querySelector(".spots-left"));
        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        signupForm.reset();
        await fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
