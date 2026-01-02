// Global variables
let currentStep = 1;
let quizData = {};
let selectedUserType = '';

// Navigation functions
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
}

// User type selection
function selectUserType(button) {
    document.querySelectorAll('.user-type-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    button.classList.add('selected');
    selectedUserType = button.textContent.trim();
}

// Quiz functions
function selectOption(element, name, value) {
    const options = element.parentNode.querySelectorAll('.quiz-option');
    options.forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
    element.querySelector('input').checked = true;
    quizData[name] = value;
}

function selectMultiple(element, name, value) {
    element.classList.toggle('selected');
    const checkbox = element.querySelector('input');
    checkbox.checked = !checkbox.checked;
    
    if (!quizData[name]) quizData[name] = [];
    if (checkbox.checked) {
        quizData[name].push(value);
    } else {
        quizData[name] = quizData[name].filter(item => item !== value);
    }
}

function nextStep() {
    if (currentStep < 4) {
        document.getElementById(`step${currentStep}`).classList.remove('active');
        currentStep++;
        document.getElementById(`step${currentStep}`).classList.add('active');
        
        document.getElementById('prevBtn').style.display = 'block';
        if (currentStep === 4) {
            document.getElementById('nextBtn').textContent = 'Complete Quiz';
            document.getElementById('nextBtn').onclick = completeQuiz;
        }
    }
}

function previousStep() {
    if (currentStep > 1) {
        document.getElementById(`step${currentStep}`).classList.remove('active');
        currentStep--;
        document.getElementById(`step${currentStep}`).classList.add('active');
        
        if (currentStep === 1) {
            document.getElementById('prevBtn').style.display = 'none';
        }
        document.getElementById('nextBtn').textContent = 'Next';
        document.getElementById('nextBtn').onclick = nextStep;
    }
}

function completeQuiz() {
    // Simulate quiz completion
    alert('🎉 Quiz completed! Your results are ready on the dashboard.');
    showSection('dashboard');
    
    // Animate progress bars
    setTimeout(() => {
        document.querySelectorAll('.progress-fill').forEach(bar => {
            const width = bar.style.width;
            bar.style.width = '0%';
            setTimeout(() => {
                bar.style.width = width;
            }, 100);
        });
    }, 500);
}

// Chatbot functions
function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    if (message) {
        addMessage(message, 'user');
        input.value = '';
        
        // Simulate bot response
        setTimeout(() => {
            const response = getBotResponse(message);
            addMessage(response, 'bot');
        }, 1000);
    }
}

function quickQuestion(question) {
    addMessage(question, 'user');
    setTimeout(() => {
        const response = getBotResponse(question);
        addMessage(response, 'bot');
    }, 1000);
}

function addMessage(text, sender) {
    const messagesContainer = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    messageDiv.textContent = text;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function getBotResponse(message) {
    const responses = {
        'What can I do after B.Com?': 'Great question! After B.Com, you have many exciting options:\n\n🎯 Career Paths:\n• Financial Analyst\n• Digital Marketing Specialist\n• Business Analyst\n• HR Specialist\n• Data Analytics\n\n📚 Further Studies:\n• MBA\n• CA/CS/CMA\n• Digital Marketing Certification\n• Data Science Courses\n\nWould you like detailed information about any specific path?',
        
        'How to switch to tech career?': 'Switching to tech is absolutely possible! Here\'s your roadmap:\n\n🚀 Step 1: Choose Your Path\n• Web Development (3-6 months)\n• Data Science (6-9 months)\n• Digital Marketing (2-4 months)\n• UI/UX Design (4-6 months)\n\n📖 Step 2: Learn Online\n• Free resources: FreeCodeCamp, Coursera\n• Practice projects\n• Build a portfolio\n\n🤝 Step 3: Network & Apply\n• Join tech communities\n• Start with internships\n• Highlight transferable skills\n\nWhich tech field interests you most?',
        
        'Best skills for 2025?': 'Here are the top in-demand skills for 2025:\n\n🤖 Tech Skills:\n• AI/Machine Learning\n• Cloud Computing (AWS, Azure)\n• Cybersecurity\n• Data Analysis\n• Mobile App Development\n\n🧠 Soft Skills:\n• Critical Thinking\n• Adaptability\n• Leadership\n• Communication\n• Problem Solving\n\n🎨 Creative Skills:\n• UX/UI Design\n• Content Creation\n• Digital Marketing\n\nStart with one that aligns with your interests!',
        
        'How to prepare for interviews?': 'Here\'s your complete interview preparation guide:\n\n📋 Before the Interview:\n• Research the company thoroughly\n• Practice common questions\n• Prepare STAR method examples\n• Update your portfolio/resume\n\n💬 During the Interview:\n• Arrive 10 minutes early\n• Maintain eye contact\n• Ask thoughtful questions\n• Show enthusiasm\n\n✨ Common Questions to Practice:\n• Tell me about yourself\n• Why this company?\n• Your strengths/weaknesses\n• Where do you see yourself in 5 years?\n\nWould you like mock interview practice?'
    };
    
    // Check for exact matches first
    if (responses[message]) {
        return responses[message];
    }
    
    // Simple keyword matching for other questions
    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes('salary') || lowerMessage.includes('pay')) {
        return 'Salary ranges vary by location and experience. Here are average ranges in India:\n\n💰 Entry Level:\n• Software Developer: ₹3-6 LPA\n• Data Analyst: ₹3-5 LPA\n• UI/UX Designer: ₹3-5 LPA\n\n🚀 Experienced (3-5 years):\n• Software Developer: ₹8-15 LPA\n• Data Scientist: ₹10-20 LPA\n• Product Manager: ₹12-25 LPA\n\nFocus on building skills - salary growth follows!';
    }
    
    if (lowerMessage.includes('course') || lowerMessage.includes('learn')) {
        return 'I\'d love to recommend courses! What field interests you?\n\n🎯 Popular Learning Paths:\n• Programming: Python, JavaScript\n• Design: Figma, Adobe Creative Suite\n• Marketing: Google Ads, SEO\n• Data: Excel, SQL, Python\n\nTell me your interest area for specific recommendations!';
    }
    
    if (lowerMessage.includes('career change') || lowerMessage.includes('switch')) {
        return 'Career transitions are exciting! Here\'s how to make it smooth:\n\n🎯 Steps:\n1. Identify transferable skills\n2. Take relevant courses/certifications\n3. Start with freelance/part-time projects\n4. Network in your target field\n5. Update your resume to highlight relevant experience\n\n💡 Pro Tip: Don\'t wait for perfect preparation - start applying when you\'re 70% ready!\n\nWhat field are you considering switching to?';
    }
    
    // Default response
    return 'That\'s a great question! I\'m here to help with career guidance, course recommendations, skill development, and interview preparation.\n\nSome things I can help you with:\n• Career path suggestions\n• Skill development roadmaps\n• Course recommendations\n• Interview preparation\n• Resume tips\n• Salary expectations\n\nCould you be more specific about what you\'d like to know?';
}

function handleEnter(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

// Initialize animations on load
window.addEventListener('load', function() {
    // Animate navbar on scroll
    window.addEventListener('scroll', function() {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(255, 255, 255, 0.98)';
            navbar.style.boxShadow = '0 4px 30px rgba(0,0,0,0.15)';
        } else {
            navbar.style.background = 'rgba(255, 255, 255, 0.95)';
            navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.1)';
        }
    });

    // Add floating animation to elements
    const floatingElements = document.querySelectorAll('.floating-element');
    floatingElements.forEach((element, index) => {
        element.style.animationDelay = `${index * 0.5}s`;
    });
}); 