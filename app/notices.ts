export const defaults={
 bulletin:{title:'Radio communications',message:'When clearing a stop, include each service you provided in one short transmission.',extra:'“Welfare check, gallon of gas, traffic control. Back in service.”',revision:0},
 safety:{title:'Mind the queue',message:'As traffic backs up, the end of the queue moves farther from the scene. What’s your first sign that drivers need more warning?',extra:'',revision:0},
 events:{title:'',message:'',extra:'',revision:0},
 recognition:{title:'',message:'Thank you to the crews who stayed over to help the next shift clear the roadway.',extra:'',revision:0}
}
export type Section=keyof typeof defaults
export type Notice=typeof defaults[Section]
export const labels={bulletin:'Operations Bulletin',safety:'Safety Spotlight',events:'Upcoming Events',recognition:'Operator Recognition'}
