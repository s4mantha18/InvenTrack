
function getMonthName (number){
const months=["January","February","March","April","May","June","July"
,"August","September","October","November","December"];
if (number<1 || number>12){
    return "Invalid Month";
}
else if (number >= 1 && number <= 12){
    return months[number-1];
}
}
module.exports=getMonthName;

