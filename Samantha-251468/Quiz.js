const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
function getMonthName(number) {
  if (number < 1 || number > 12) {
    return "Invalid Month";
  } else if (number >= 1 && number <= 12) {
    return `${months[number - 1]}`;
  }
}
module.exports = getMonthName;
getMonthName(1);
getMonthName(2);
getMonthName(3);
getMonthName(5);
