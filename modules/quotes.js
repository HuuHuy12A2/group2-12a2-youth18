export function initRandomQuotes() {
    const studentItems = document.querySelectorAll(".student-list li");
    const quoteText = document.querySelector(".quote-text");
    if (!quoteText) return;

    const studentNames = Array.from(studentItems).map(item => item.textContent.trim()).filter(Boolean);
    const getRandomName = () => studentNames[Math.floor(Math.random() * studentNames.length)] || "Bạn";

    const quotes = [
        () => `${getRandomName()} lên bảng nào, học bài chưa em.`,
        () => `${getRandomName()} ơi.`,
        "Số 15 ơi, cậu là người đặc biệt á:3",
        "Ba năm chỉ là bắt đầu của hành trình dài phía trước.",
        "Thanh xuân là thứ đẹp nhất mà chúng ta từng có.",
        "Cảm ơn vì đã là một phần của tuổi 18.",
        "12A2, một thời để nhớ.",
        "Ba năm không dài, nhưng đủ biến người lạ thành 'đồng bọn'.",
        "Chúng ta từng hứa sẽ học chăm hơn... từ tuần sau.",
        "Tuổi 18: chưa già để tiếc nuối, chẳng trẻ để vô tư.",
        "Đi học vì tương lai, ở lại vì bạn bè.",
        "Kỉ niệm nhiều đến mức phải thi lại mới nhớ hết.",
        "Lớp mình không hoàn hảo, nhưng hoàn cảnh đưa đẩy nên thành huyền thoại.",
        "Ơ kìa, đừng khóc chứ!",
        "MƯỜI điểm!",
        "Thanh xuân giống bài kiểm tra 15 phút-trôi qua nhanh mà chưa kịp chuẩn bị.",
        "Thanh xuân là khi ta cười nhiều hơn khóc... và khóc vì Toán Lý Hóa.",
        "Ba năm đủ để nhớ tên nhau, và nhớ cả những lần bị gọi lên bảng.",
        "Nếu thời gian quay lại, chắc mình vẫn chọn ngồi đúng chỗ cũ và cùng người ấy.",
        "Học hành có thể quên, nhưng trò nghịch thì nhớ mãi.",
        "Chúng ta rồi sẽ khác đi, nhưng hi vọng vẫn cười như ngày hôm nay.",
        "Cảm ơn vì đã cùng lớn lên - dù lớn hơi chậm.",
        "Thanh xuân là quãng thời gian ta vừa sợ kiểm tra miệng, vừa sợ một ngày không còn được gọi tên.",
        "Thanh xuân là khi ta giận nhau vì chuyện nhỏ xíu, rồi lại làm hòa bằng một ly trà sữa.",
        "Chúng ta đếm từng ngày ra trường, không ngờ sau này lại đếm từng ngày để nhớ.",
        "Cấp ba dạy ta nhiều thứ:Toán, Văn, Lý, Sử,... và cả cách để thương một người.",
        "Hóa ra điều khó nhất không phải là bài kiểm tra cuối cùng mà là nói lời tạm biệt.",
        "Lấy thanh xuân đầu tư vào HDPE thì ngon luôn!",
        "Ước gì mùa đông đến đây để đóng băng thời gian này lại cùng những kỉ niệm khó phai nhòa.",
        "Thời gian trôi nhanh khiến thanh xuân tuột mất như mất người mãi mãi."
    ];

    const changeQuote = () => {
        quoteText.classList.add("fade");
        setTimeout(() => {
            const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
            quoteText.textContent = typeof randomQuote === "function" ? randomQuote() : randomQuote;
            quoteText.classList.remove("fade");
        }, 500);
    };

    changeQuote();
    setInterval(changeQuote, 30000);
}
